import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

/* --------------------------------- profile -------------------------------- */

export const getMyProfile = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data } = await context.supabase
      .from("profiles")
      .select("id, display_name, profession, onboarding, plan")
      .eq("id", context.userId)
      .single();
    return data;
  });

export const saveOnboarding = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z
      .object({
        displayName: z.string().min(1),
        profession: z.string(),
        answers: z.record(z.string(), z.string()),
      })
      .parse(d),
  )
  .handler(async ({ context, data }) => {
    const { error } = await context.supabase
      .from("profiles")
      .update({
        display_name: data.displayName,
        profession: data.profession,
        onboarding: data.answers,
      })
      .eq("id", context.userId);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

/* ------------------------------- plan usage ------------------------------- */

const PLAN_BOOK_LIMIT = { free: 2, reader: 10, deep_reader: 30 } as const;
type PlanId = keyof typeof PLAN_BOOK_LIMIT;

function monthStartISO() {
  const d = new Date();
  d.setUTCDate(1);
  d.setUTCHours(0, 0, 0, 0);
  return d.toISOString();
}

export const getPlanUsage = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const db = context.supabase;
    const { data: profile } = await db
      .from("profiles")
      .select("plan, plan_expires_at")
      .eq("id", context.userId)
      .maybeSingle();
    let plan = (profile?.plan ?? "free") as PlanId;
    const expired =
      plan !== "free" &&
      (!profile?.plan_expires_at ||
        new Date(profile.plan_expires_at).getTime() <= Date.now());
    if (expired) plan = "free";
    const { count } = await db
      .from("books")
      .select("id", { count: "exact", head: true })
      .eq("user_id", context.userId)
      .gte("created_at", monthStartISO());
    const limit = PLAN_BOOK_LIMIT[plan];
    const used = count ?? 0;
    return { plan, limit, used, remaining: Math.max(0, limit - used) };
  });

/* ---------------------------------- books --------------------------------- */



export const listBooks = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data: books, error } = await context.supabase
      .from("books")
      .select("id, title, file_name, file_type, page_count, has_index, last_studied_at, created_at")
      .eq("user_id", context.userId)
      .order("created_at", { ascending: false });
    if (error) throw new Error(error.message);
    const ids = (books ?? []).map((b) => b.id);
    if (!ids.length) return { books: [] };

    const { data: topics } = await context.supabase
      .from("topics")
      .select("id, book_id, title, mastery, last_studied_at")
      .in("book_id", ids);

    const byBook = new Map<string, NonNullable<typeof topics>>();
    for (const t of topics ?? []) {
      byBook.set(t.book_id, [...(byBook.get(t.book_id) ?? []), t]);
    }
    return {
      books: (books ?? []).map((b) => {
        const ts = byBook.get(b.id) ?? [];
        const scored = ts.filter((t) => t.mastery != null);
        const mastery = scored.length
          ? Math.round(scored.reduce((s, t) => s + Number(t.mastery), 0) / scored.length)
          : null;
        const last = ts
          .filter((t) => t.last_studied_at)
          .sort((a, b) => String(b.last_studied_at).localeCompare(String(a.last_studied_at)))[0];
        return {
          ...b,
          topicCount: ts.length,
          mastery,
          lastTopic: last?.title ?? null,
        };
      }),
    };
  });

/* ------------------------- streaming upload pipeline ----------------------- */
/*
 * The upload is split into small steps so the browser never has to ship a
 * multi-megabyte payload in one request:
 *   1. beginBookUpload  – quota check + book row (status "processing")
 *   2. saveBookTopics   – detected chapters/topics
 *   3. storeChunkBatch  – embeds a batch server-side and stores it immediately
 *   4. finishBookUpload – marks the book ready (or failed)
 * Because progress lives on the book row, a refresh or a failed batch can
 * resume instead of restarting.
 */

async function effectivePlan(
  db: { from: (t: string) => any },
  userId: string,
): Promise<PlanId> {
  const { data: profile } = await db
    .from("profiles")
    .select("plan, plan_expires_at")
    .eq("id", userId)
    .maybeSingle();
  let plan = (profile?.plan ?? "free") as PlanId;
  if (
    plan !== "free" &&
    (!profile?.plan_expires_at ||
      new Date(profile.plan_expires_at).getTime() <= Date.now())
  ) {
    plan = "free";
  }
  return plan;
}

export const beginBookUpload = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z
      .object({
        id: z.string(),
        title: z.string(),
        fileName: z.string(),
        fileType: z.string(),
        pageCount: z.number(),
        totalChunks: z.number(),
      })
      .parse(d),
  )
  .handler(async ({ context, data }) => {
    const db = context.supabase;

    // Resuming an interrupted upload of the same book: no new quota usage.
    const { data: existing } = await db
      .from("books")
      .select("id, processed_chunks")
      .eq("id", data.id)
      .eq("user_id", context.userId)
      .maybeSingle();
    if (existing) {
      await db
        .from("books")
        .update({ status: "processing", process_error: null })
        .eq("id", data.id)
        .eq("user_id", context.userId);
      return { resumed: true, processedChunks: existing.processed_chunks ?? 0 };
    }

    const plan = await effectivePlan(db as never, context.userId);
    const limit = PLAN_BOOK_LIMIT[plan];
    const { count } = await db
      .from("books")
      .select("id", { count: "exact", head: true })
      .eq("user_id", context.userId)
      .gte("created_at", monthStartISO());
    if ((count ?? 0) >= limit) {
      throw new Error(
        `Your ${plan === "free" ? "Free" : plan === "reader" ? "Reader" : "Deep Reader"} plan allows ${limit} books per month. Upgrade to add more.`,
      );
    }

    const { error } = await db.from("books").insert({
      id: data.id,
      user_id: context.userId,
      title: data.title,
      file_name: data.fileName,
      file_type: data.fileType,
      page_count: data.pageCount,
      has_index: false,
      status: "processing",
      processed_chunks: 0,
      total_chunks: data.totalChunks,
    });
    if (error) throw new Error(error.message);
    return { resumed: false, processedChunks: 0 };
  });

export const saveBookTopics = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z
      .object({
        bookId: z.string(),
        title: z.string(),
        hasIndex: z.boolean(),
        topics: z.array(
          z.object({
            id: z.string(),
            title: z.string(),
            chapterTitle: z.string(),
            isChapter: z.boolean(),
            manual: z.boolean().optional(),
          }),
        ),
      })
      .parse(d),
  )
  .handler(async ({ context, data }) => {
    const db = context.supabase;
    await db
      .from("books")
      .update({ title: data.title, has_index: data.hasIndex })
      .eq("id", data.bookId)
      .eq("user_id", context.userId);

    await db.from("topics").delete().eq("book_id", data.bookId).eq("user_id", context.userId);
    if (data.topics.length) {
      const { error } = await db.from("topics").insert(
        data.topics.map((t, i) => ({
          id: t.id,
          book_id: data.bookId,
          user_id: context.userId,
          chapter_title: t.chapterTitle,
          title: t.title,
          is_chapter: t.isChapter,
          manual: Boolean(t.manual),
          sort_order: i,
        })),
      );
      if (error) throw new Error(error.message);
    }
    return { ok: true };
  });

/** Embeds one batch of chunks on the server and stores it right away. */
export const storeChunkBatch = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z
      .object({
        bookId: z.string(),
        startIndex: z.number(),
        chunks: z.array(
          z.object({
            text: z.string(),
            page: z.number(),
            kind: z.string(),
            chapterTitle: z.string().nullable(),
            topicId: z.string().nullable(),
            topicTitle: z.string().nullable(),
          }),
        ),
      })
      .parse(d),
  )
  .handler(async ({ context, data }) => {
    const db = context.supabase;
    const { embed } = await import("./gateway.server");
    const vectors = await embed(data.chunks.map((c) => c.text.slice(0, 6000)));

    // Make retries idempotent.
    await db
      .from("book_chunks")
      .delete()
      .eq("book_id", data.bookId)
      .eq("user_id", context.userId)
      .gte("sort_order", data.startIndex)
      .lt("sort_order", data.startIndex + data.chunks.length);

    const { error } = await db.from("book_chunks").insert(
      data.chunks.map((c, n) => ({
        book_id: data.bookId,
        user_id: context.userId,
        topic_id: c.topicId,
        chapter_title: c.chapterTitle,
        topic_title: c.topicTitle,
        page: c.page,
        kind: c.kind,
        text: c.text,
        embedding: vectors[n] ? JSON.stringify(vectors[n]) : null,
        sort_order: data.startIndex + n,
      })),
    );
    if (error) throw new Error(error.message);
    return { vectors };
  });

export const finishBookUpload = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z
      .object({
        bookId: z.string(),
        status: z.enum(["ready", "failed"]),
        processedChunks: z.number(),
        error: z.string().nullable().optional(),
      })
      .parse(d),
  )
  .handler(async ({ context, data }) => {
    const { error } = await context.supabase
      .from("books")
      .update({
        status: data.status,
        processed_chunks: data.processedChunks,
        process_error: data.error ?? null,
      })
      .eq("id", data.bookId)
      .eq("user_id", context.userId);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

/** Used after a refresh to show/resume an upload that never finished. */
export const getUploadStatus = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ bookId: z.string() }).parse(d))
  .handler(async ({ context, data }) => {
    const { data: book } = await context.supabase
      .from("books")
      .select("id, title, status, processed_chunks, total_chunks, process_error")
      .eq("id", data.bookId)
      .eq("user_id", context.userId)
      .maybeSingle();
    return { book: book ?? null };
  });


const chunkSchema = z.object({
  id: z.string(),
  text: z.string(),
  page: z.number(),
  kind: z.string(),
  chapterTitle: z.string().nullable(),
  topicId: z.string().nullable(),
  topicTitle: z.string().nullable(),
  embedding: z.array(z.number()).nullable(),
});

export const saveProcessedBook = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z
      .object({
        book: z.object({
          id: z.string(),
          title: z.string(),
          fileName: z.string(),
          fileType: z.string(),
          pageCount: z.number(),
          hasIndex: z.boolean(),
        }),
        topics: z.array(
          z.object({
            id: z.string(),
            title: z.string(),
            chapterTitle: z.string(),
            isChapter: z.boolean(),
            manual: z.boolean().optional(),
          }),
        ),
        chunks: z.array(chunkSchema),
      })
      .parse(d),
  )
  .handler(async ({ context, data }) => {
    const db = context.supabase;

    // Enforce monthly upload limits per plan (expired paid plans fall back to Free).
    const { data: profile } = await db
      .from("profiles")
      .select("plan, plan_expires_at")
      .eq("id", context.userId)
      .maybeSingle();
    let plan = (profile?.plan ?? "free") as PlanId;
    if (
      plan !== "free" &&
      (!profile?.plan_expires_at ||
        new Date(profile.plan_expires_at).getTime() <= Date.now())
    ) {
      plan = "free";
    }
    const limit = PLAN_BOOK_LIMIT[plan];
    const { count } = await db
      .from("books")
      .select("id", { count: "exact", head: true })
      .eq("user_id", context.userId)
      .gte("created_at", monthStartISO());
    if ((count ?? 0) >= limit) {
      throw new Error(
        `Your ${plan === "free" ? "Free" : plan === "reader" ? "Reader" : "Deep Reader"} plan allows ${limit} books per month. Upgrade to add more.`,
      );
    }


    const { error: bErr } = await db.from("books").insert({
      id: data.book.id,
      user_id: context.userId,
      title: data.book.title,
      file_name: data.book.fileName,
      file_type: data.book.fileType,
      page_count: data.book.pageCount,
      has_index: data.book.hasIndex,
    });
    if (bErr) throw new Error(bErr.message);

    if (data.topics.length) {
      const { error } = await db.from("topics").insert(
        data.topics.map((t, i) => ({
          id: t.id,
          book_id: data.book.id,
          user_id: context.userId,
          chapter_title: t.chapterTitle,
          title: t.title,
          is_chapter: t.isChapter,
          manual: Boolean(t.manual),
          sort_order: i,
        })),
      );
      if (error) throw new Error(error.message);
    }

    for (let i = 0; i < data.chunks.length; i += 200) {
      const slice = data.chunks.slice(i, i + 200);
      const { error } = await db.from("book_chunks").insert(
        slice.map((c, n) => ({
          book_id: data.book.id,
          user_id: context.userId,
          topic_id: c.topicId,
          chapter_title: c.chapterTitle,
          topic_title: c.topicTitle,
          page: c.page,
          kind: c.kind,
          text: c.text,
          embedding: c.embedding ? JSON.stringify(c.embedding) : null,
          sort_order: i + n,
        })),
      );
      if (error) throw new Error(error.message);
    }
    return { ok: true, bookId: data.book.id };
  });

export const loadBook = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ bookId: z.string() }).parse(d))
  .handler(async ({ context, data }) => {
    const db = context.supabase;
    const { data: book, error } = await db
      .from("books")
      .select("id, title, file_name, file_type, page_count, has_index")
      .eq("id", data.bookId)
      .eq("user_id", context.userId)
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (!book) throw new Error("Book not found.");

    const { data: topics } = await db
      .from("topics")
      .select("id, title, chapter_title, is_chapter, manual, mastery, last_studied_at, sort_order")
      .eq("book_id", data.bookId)
      .order("sort_order");

    type ChunkRow = {
      id: string;
      text: string;
      page: number | null;
      kind: string;
      chapter_title: string | null;
      topic_id: string | null;
      topic_title: string | null;
      embedding: string | null;
      sort_order: number;
    };
    const chunks: ChunkRow[] = [];
    const PAGE = 1000;
    for (let from = 0; ; from += PAGE) {
      const { data: rows, error: cErr } = await db
        .from("book_chunks")
        .select("id, text, page, kind, chapter_title, topic_id, topic_title, embedding, sort_order")
        .eq("book_id", data.bookId)
        .order("sort_order")
        .range(from, from + PAGE - 1);
      if (cErr) throw new Error(cErr.message);
      chunks.push(...((rows ?? []) as ChunkRow[]));
      if (!rows || rows.length < PAGE) break;
    }

    return { book, topics: topics ?? [], chunks };
  });

export const deleteBook = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ bookId: z.string() }).parse(d))
  .handler(async ({ context, data }) => {
    const { error } = await context.supabase
      .from("books")
      .delete()
      .eq("id", data.bookId)
      .eq("user_id", context.userId);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

/* ------------------------------ chat history ------------------------------ */

export const saveChatMessages = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z
      .object({
        bookId: z.string(),
        topicId: z.string(),
        messages: z.array(
          z.object({
            role: z.enum(["user", "assistant"]),
            content: z.string(),
            sources: z.any().optional(),
          }),
        ),
      })
      .parse(d),
  )
  .handler(async ({ context, data }) => {
    const { error } = await context.supabase.from("chat_messages").insert(
      data.messages.map((m) => ({
        user_id: context.userId,
        book_id: data.bookId,
        topic_id: data.topicId,
        role: m.role,
        content: m.content,
        sources: m.sources ?? null,
      })),
    );
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const loadChat = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ bookId: z.string() }).parse(d))
  .handler(async ({ context, data }) => {
    const { data: rows, error } = await context.supabase
      .from("chat_messages")
      .select("topic_id, role, content, sources, created_at")
      .eq("book_id", data.bookId)
      .eq("user_id", context.userId)
      .order("created_at");
    if (error) throw new Error(error.message);
    return { messages: rows ?? [] };
  });

/* -------------------------------- assessments ----------------------------- */

export const saveAssessment = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z
      .object({
        bookId: z.string(),
        difficulty: z.string(),
        questions: z.array(
          z.object({
            id: z.string(),
            topicId: z.string(),
            topicTitle: z.string(),
            chapterTitle: z.string(),
            prompt: z.string(),
            type: z.string(),
            difficulty: z.string(),
            options: z.array(z.string()).nullable().optional(),
            maxScore: z.number(),
            expectedConcepts: z.array(z.string()),
            context: z.string(),
          }),
        ),
      })
      .parse(d),
  )
  .handler(async ({ context, data }) => {
    const db = context.supabase;
    const { data: row, error } = await db
      .from("assessments")
      .insert({
        user_id: context.userId,
        book_id: data.bookId,
        difficulty: data.difficulty,
        question_count: data.questions.length,
        status: "in_progress",
      })
      .select("id")
      .single();
    if (error) throw new Error(error.message);
    const { error: qErr } = await db.from("assessment_questions").insert(
      data.questions.map((q, i) => ({
        id: q.id,
        assessment_id: row.id,
        user_id: context.userId,
        topic_id: q.topicId,
        topic_title: q.topicTitle,
        chapter_title: q.chapterTitle,
        prompt: q.prompt,
        type: q.type,
        difficulty: q.difficulty,
        options: q.options ?? null,
        max_score: q.maxScore,
        expected_concepts: q.expectedConcepts,
        context: q.context.slice(0, 3000),
        sort_order: i,
      })),
    );
    if (qErr) throw new Error(qErr.message);
    return { assessmentId: row.id as string };
  });

export const gradeAssessment = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z
      .object({
        assessmentId: z.string(),
        evaluation: z.object({
          overall: z.number(),
          summary: z.string(),
          understoodWell: z.array(z.string()),
          revisit: z.array(z.string()),
          recommendations: z.array(z.string()),
          topicScores: z.array(
            z.object({ topicId: z.string(), topicTitle: z.string(), percent: z.number() }),
          ),
          difficultyScores: z.array(
            z.object({ difficulty: z.string(), percent: z.number() }),
          ),
        }),
        answers: z.array(
          z.object({
            id: z.string(),
            answer: z.string(),
            score: z.number(),
            verdict: z.string(),
            whyLost: z.string(),
            correctIdea: z.string(),
          }),
        ),
      })
      .parse(d),
  )
  .handler(async ({ context, data }) => {
    const db = context.supabase;
    for (const a of data.answers) {
      await db
        .from("assessment_questions")
        .update({
          answer: a.answer,
          score: a.score,
          verdict: a.verdict,
          why_lost: a.whyLost,
          correct_idea: a.correctIdea,
        })
        .eq("id", a.id)
        .eq("user_id", context.userId);
    }
    const { error } = await db
      .from("assessments")
      .update({
        status: "graded",
        overall: data.evaluation.overall,
        summary: data.evaluation.summary,
        understood_well: data.evaluation.understoodWell,
        revisit: data.evaluation.revisit,
        recommendations: data.evaluation.recommendations,
        topic_scores: data.evaluation.topicScores,
        difficulty_scores: data.evaluation.difficultyScores,
      })
      .eq("id", data.assessmentId)
      .eq("user_id", context.userId);
    if (error) throw new Error(error.message);

    // Update per-topic mastery (running average) + last studied.
    for (const ts of data.evaluation.topicScores) {
      const { data: existing } = await db
        .from("topics")
        .select("mastery")
        .eq("id", ts.topicId)
        .eq("user_id", context.userId)
        .maybeSingle();
      const prev = existing?.mastery != null ? Number(existing.mastery) : null;
      const mastery = prev == null ? ts.percent : Math.round(prev * 0.5 + ts.percent * 0.5);
      await db
        .from("topics")
        .update({ mastery, last_studied_at: new Date().toISOString() })
        .eq("id", ts.topicId)
        .eq("user_id", context.userId);
    }
    return { ok: true };
  });

export const listAssessments = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ bookId: z.string().optional() }).parse(d))
  .handler(async ({ context, data }) => {
    let q = context.supabase
      .from("assessments")
      .select("id, book_id, difficulty, question_count, status, overall, summary, understood_well, revisit, recommendations, topic_scores, difficulty_scores, created_at")
      .eq("user_id", context.userId)
      .order("created_at", { ascending: false });
    if (data.bookId) q = q.eq("book_id", data.bookId);
    const { data: rows, error } = await q;
    if (error) throw new Error(error.message);
    return { assessments: rows ?? [] };
  });

export const loadAssessment = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ assessmentId: z.string() }).parse(d))
  .handler(async ({ context, data }) => {
    const db = context.supabase;
    const { data: a, error } = await db
      .from("assessments")
      .select("*")
      .eq("id", data.assessmentId)
      .eq("user_id", context.userId)
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (!a) throw new Error("Assessment not found.");
    const { data: qs, error: qErr } = await db
      .from("assessment_questions")
      .select("*")
      .eq("assessment_id", data.assessmentId)
      .order("sort_order");
    if (qErr) throw new Error(qErr.message);
    return { assessment: a, questions: qs ?? [] };
  });

/* -------------------------------- activity -------------------------------- */

export const recordEvent = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z
      .object({
        bookId: z.string().nullable(),
        topicId: z.string().nullable(),
        kind: z.string(),
        label: z.string(),
        meta: z.any().optional(),
      })
      .parse(d),
  )
  .handler(async ({ context, data }) => {
    await context.supabase.from("study_events").insert({
      user_id: context.userId,
      book_id: data.bookId,
      topic_id: data.topicId,
      kind: data.kind,
      label: data.label,
      meta: data.meta ?? null,
    });
    if (data.bookId) {
      await context.supabase
        .from("books")
        .update({ last_studied_at: new Date().toISOString() })
        .eq("id", data.bookId)
        .eq("user_id", context.userId);
    }
    return { ok: true };
  });

export const getDashboard = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const db = context.supabase;
    const { data: events } = await db
      .from("study_events")
      .select("kind, label, created_at, book_id")
      .eq("user_id", context.userId)
      .order("created_at", { ascending: false })
      .limit(8);
    const { data: topics } = await db
      .from("topics")
      .select("id, book_id, title, chapter_title, mastery, last_studied_at")
      .eq("user_id", context.userId);
    const { data: books } = await db
      .from("books")
      .select("id, title")
      .eq("user_id", context.userId);
    const bookTitles = new Map((books ?? []).map((b) => [b.id, b.title]));
    const ts = topics ?? [];
    const scored = ts.filter((t) => t.mastery != null);
    const overall = scored.length
      ? Math.round(scored.reduce((s, t) => s + Number(t.mastery), 0) / scored.length)
      : null;
    const weak = scored
      .filter((t) => Number(t.mastery) < 65)
      .sort((a, b) => Number(a.mastery) - Number(b.mastery))
      .slice(0, 5)
      .map((t) => ({ ...t, bookTitle: bookTitles.get(t.book_id) ?? "" }));
    const strong = scored
      .filter((t) => Number(t.mastery) >= 80)
      .sort((a, b) => Number(b.mastery) - Number(a.mastery))
      .slice(0, 5);
    return {
      events: (events ?? []).map((e) => ({
        ...e,
        bookTitle: e.book_id ? (bookTitles.get(e.book_id) ?? null) : null,
      })),
      overallMastery: overall,
      weakTopics: weak,
      strongTopics: strong,
      topicCount: ts.length,
    };
  });

export const getProgress = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const db = context.supabase;
    const { data: books } = await db
      .from("books")
      .select("id, title, created_at")
      .eq("user_id", context.userId)
      .order("created_at", { ascending: false });
    const { data: topics } = await db
      .from("topics")
      .select("id, book_id, title, chapter_title, mastery, last_studied_at")
      .eq("user_id", context.userId);
    const { data: assessments } = await db
      .from("assessments")
      .select("id, book_id, overall, question_count, difficulty, created_at")
      .eq("user_id", context.userId)
      .eq("status", "graded")
      .order("created_at", { ascending: false })
      .limit(50);
    return { books: books ?? [], topics: topics ?? [], assessments: assessments ?? [] };
  });

/* -------------------------------- feedback -------------------------------- */

export const submitFeedback = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z
      .object({
        rating: z.number().int().min(1).max(5),
        message: z.string().min(1).max(4000),
        page: z.string().max(200).optional(),
      })
      .parse(d),
  )
  .handler(async ({ context, data }) => {
    const { error } = await context.supabase.from("feedback").insert({
      user_id: context.userId,
      rating: data.rating,
      message: data.message,
      page: data.page ?? null,
    });
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const listMyFeedback = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data } = await context.supabase
      .from("feedback")
      .select("id, rating, message, created_at")
      .eq("user_id", context.userId)
      .order("created_at", { ascending: false })
      .limit(5);
    return { feedback: data ?? [] };
  });
