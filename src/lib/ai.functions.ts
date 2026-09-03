import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { chat, embed, parseJson, GatewayError } from "./gateway.server";

/* ---------------------------------- utils --------------------------------- */

function fail(e: unknown): never {
  if (e instanceof GatewayError) throw new Error(e.message);
  throw new Error(
    e instanceof Error ? e.message : "Something went wrong. Please retry.",
  );
}

/* -------------------------- 1. embeddings (batched) ------------------------ */

export const embedTexts = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { texts: string[] }) => d)
  .handler(async ({ data }) => {
    try {
      return { vectors: await embed(data.texts.map((t) => t.slice(0, 6000))) };
    } catch (e) {
      fail(e);
    }
  });

/* ------------------- 2. title + table of contents detection ---------------- */

export const detectStructure = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    (d: { head: string; sampleHeadings: string; fileName: string }) => d,
  )
  .handler(async ({ data }) => {
    const system = `You analyse the opening pages of a book, textbook, or slide deck and extract its structure.
Return ONLY JSON of the shape:
{"title": string, "hasIndex": boolean, "chapters": [{"number": string|null, "title": string, "subtopics": [string]}]}
Rules:
- "hasIndex" is true only if the document really contains a table of contents / index / chapter listing, or clearly labelled chapter or section headings.
- Never invent chapters that are not evidenced by the text. If you cannot find structure, return hasIndex=false and chapters=[].
- Keep titles exactly as written in the book (trim page numbers and dot leaders).
- Include subtopics/subsections only when the book lists them.
- Maximum 40 chapters, maximum 12 subtopics each.
- "title" is the book title; fall back to a cleaned version of the file name.`;
    const user = `File name: ${data.fileName}

--- OPENING OF DOCUMENT ---
${data.head.slice(0, 30000)}

--- CANDIDATE HEADING LINES FROM THE WHOLE DOCUMENT ---
${data.sampleHeadings.slice(0, 8000)}`;
    try {
      const raw = await chat({ system, user, json: true });
      return parseJson<{
        title: string;
        hasIndex: boolean;
        chapters: { number: string | null; title: string; subtopics: string[] }[];
      }>(raw);
    } catch (e) {
      fail(e);
    }
  });

/* ------------------------- 3. topic-scoped explanation --------------------- */

export const explainTopic = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    (d: {
      bookTitle: string;
      topicTitle: string;
      chapterTitle: string;
      question: string;
      context: string;
      history: { role: "user" | "assistant"; content: string }[];
    }) => d,
  )
  .handler(async ({ data }) => {
    const system = `You are an AI study tutor for the book "${data.bookTitle}".
The learner is studying the topic "${data.topicTitle}"${
      data.chapterTitle ? ` (chapter: ${data.chapterTitle})` : ""
    }.
Answer using the retrieved book excerpts as your primary source.

Structure your answer with markdown, adapting length to the question (short question -> short answer):
- **In simple terms** — a plain explanation
- **What the book says** — grounded in the excerpts
- **Key concepts** — the ideas that matter
- **Example / real-world application** — only when it helps
- **Related ideas** — only when relevant
- **Takeaway** — one or two lines

If the question is not covered by the excerpts, start with a line:
> Not directly covered in the uploaded book.
then answer from general knowledge and say so plainly. Never pretend outside knowledge came from the book. Do not pad the answer.`;
    const user = `RETRIEVED EXCERPTS FROM "${data.bookTitle}" (topic: ${data.topicTitle}):
${data.context || "(no relevant excerpts found)"}

${
  data.history.length
    ? `EARLIER IN THIS TOPIC CONVERSATION:\n${data.history
        .map((h) => `${h.role}: ${h.content.slice(0, 800)}`)
        .join("\n")}\n\n`
    : ""
}LEARNER'S QUESTION: ${data.question}`;
    try {
      return { answer: await chat({ system, user }) };
    } catch (e) {
      fail(e);
    }
  });

/* --------------------------- 4. question generation ------------------------ */

export const generateQuestions = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    (d: {
      bookTitle: string;
      count: number;
      difficulty: "easy" | "medium" | "difficult";
      topics: { id: string; title: string; chapterTitle: string; context: string }[];
    }) => d,
  )
  .handler(async ({ data }) => {
    const diffSpec = {
      easy: "One concept or formula, direct calculation, familiar pattern. Tests basic understanding and direct application.",
      medium:
        "2-3 steps, some interpretation, combining concepts. The learner must connect multiple ideas or reason moderately.",
      difficult:
        "Multiple concepts, unusual approach, complex reasoning or significant uncertainty. Deep application and interpretation.",
    }[data.difficulty];

    const system = `You write assessments strictly grounded in provided book excerpts.
Return ONLY JSON: {"questions":[{"topicId":string,"prompt":string,"type":"conceptual"|"application"|"scenario"|"aptitude"|"analytical"|"mcq","difficulty":"easy"|"medium"|"difficult","options":[string]|null,"expectedConcepts":[string],"maxScore":number}]}
Rules:
- Exactly ${data.count} questions, spread across the provided topics.
- Every question must be answerable from that topic's excerpts. Never write generic questions.
- The requested level is ${data.difficulty.toUpperCase()} — ${diffSpec}. About 70% of questions must sit exactly at this level; the rest may sit one level below or above it for calibration. Report each question's own "difficulty". The actual cognitive load must match the label, not just the wording.
- Mix types: conceptual, application, real-world scenario, analytical, and aptitude/calculation questions when the excerpts contain formulas, numbers or quantitative reasoning. Use "mcq" for at most a quarter of the questions, and then supply exactly 4 options.
- "expectedConcepts": 2-4 short concept phrases a strong answer should demonstrate.
- "maxScore": 5 for easy, 8 for medium, 12 for difficult questions.
- "options" is null unless type is "mcq".`;

    const user = `BOOK: ${data.bookTitle}

${data.topics
  .map(
    (t) =>
      `### TOPIC id=${t.id} | ${t.title} | chapter: ${t.chapterTitle}\n${t.context.slice(
        0,
        9000,
      )}`,
  )
  .join("\n\n")}`;

    try {
      const raw = await chat({ system, user, json: true });
      return parseJson<{
        questions: {
          topicId: string;
          prompt: string;
          type: string;
          difficulty: "easy" | "medium" | "difficult";
          options: string[] | null;
          expectedConcepts: string[];
          maxScore: number;
        }[];
      }>(raw);
    } catch (e) {
      fail(e);
    }
  });

/* ------------------------------ 5. evaluation ------------------------------ */

export const evaluateAnswers = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    (d: {
      bookTitle: string;
      difficulty: string;
      items: {
        id: string;
        prompt: string;
        type: string;
        difficulty: string;
        topicTitle: string;
        chapterTitle: string;
        expectedConcepts: string[];
        context: string;
        answer: string;
        maxScore: number;
      }[];
    }) => d,
  )
  .handler(async ({ data }) => {
    const system = `You are a fair, semantic examiner. You grade a learner's answers against book context.
Return ONLY JSON:
{"results":[{"id":string,"score":number,"verdict":"strong"|"partial"|"weak","whyLost":string,"correctIdea":string}],
 "summary":string,"understoodWell":[string],"revisit":[string],"recommendations":[string]}
Rules:
- Score each answer between 0 and its maxScore. Judge understanding, reasoning, application, use of the book's principles, completeness, and whether the answer addresses the question at the stated difficulty.
- Reward semantic understanding: different wording from the book is fine, even preferred. Do not require verbatim matches.
- Empty or off-topic answers score 0.
- "whyLost": one or two sentences, concrete. Empty string if full marks.
- "correctIdea": the key idea a strong answer contains, in one or two sentences.
- "recommendations": specific revision pointers naming chapter -> topic from the questions, e.g. "Revisit Chapter 3 -> Customer Validation".
- "summary": 1-2 sentences on the overall performance.`;

    const user = `BOOK: ${data.bookTitle}
Assessment difficulty: ${data.difficulty}

${data.items
  .map(
    (i, n) => `--- QUESTION ${n + 1} (id=${i.id}, ${i.difficulty}, ${i.type})
Topic: ${i.chapterTitle} -> ${i.topicTitle}
Max score: ${i.maxScore}
Expected concepts: ${i.expectedConcepts.join("; ")}
Book context: ${i.context.slice(0, 2500)}
Question: ${i.prompt}
LEARNER ANSWER: ${i.answer?.trim() ? i.answer : "(no answer given)"}`,
  )
  .join("\n\n")}`;

    try {
      const raw = await chat({ system, user, json: true });
      return parseJson<{
        results: {
          id: string;
          score: number;
          verdict: "strong" | "partial" | "weak";
          whyLost: string;
          correctIdea: string;
        }[];
        summary: string;
        understoodWell: string[];
        revisit: string[];
        recommendations: string[];
      }>(raw);
    } catch (e) {
      fail(e);
    }
  });
