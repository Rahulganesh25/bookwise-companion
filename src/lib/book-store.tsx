import {
  createContext,
  useCallback,
  useEffect,
  useContext,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useServerFn } from "@tanstack/react-start";
import {
  detectStructure,
  embedTexts,
  evaluateAnswers,
  explainTopic,
  generateQuestions,
} from "./ai.functions";
import {
  beginBookUpload,
  finishBookUpload,
  getUploadStatus,
  gradeAssessment,
  loadBook,
  recordEvent,
  saveAssessment,
  saveBookTopics,
  storeChunkBatch,
} from "./library.functions";
import { ParseError, parseDocument } from "./parse";
import {
  assignChunksToTopics,
  chunkDocument,
  contextBlock,
  findManualTopic,
  flattenTopics,
  retrieve,
} from "./rag";

import type {
  Book,
  Chapter,
  ChatTurn,
  Difficulty,
  Evaluation,
  Question,
  TopicNode,
} from "./types";

const MAX_CHUNKS = 700;
const BATCH = 64;
/** Batches embedded+stored in parallel. Sequential batching was the bottleneck. */
const CONCURRENCY = 4;
const CHECKPOINT_KEY = "bc_upload";

type Checkpoint = {
  bookId: string;
  fileName: string;
  fileSize: number;
  title: string;
};

function readCheckpoint(): Checkpoint | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(CHECKPOINT_KEY);
    return raw ? (JSON.parse(raw) as Checkpoint) : null;
  } catch {
    return null;
  }
}

function writeCheckpoint(cp: Checkpoint) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(CHECKPOINT_KEY, JSON.stringify(cp));
  } catch {
    /* storage unavailable — progress still lives on the book row */
  }
}

function clearCheckpoint() {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(CHECKPOINT_KEY);
  } catch {
    /* ignore */
  }
}

export type Stage =
  | "idle"
  | "reading"
  | "structuring"
  | "indexing"
  | "saving"
  | "ready"
  | "error";

type Ctx = ReturnType<typeof useBookState>;
const BookCtx = createContext<Ctx | null>(null);

function uid() {
  return Math.random().toString(36).slice(2, 10);
}

function headingCandidates(text: string) {
  return text
    .split(/\n|(?<=\.)\s{2,}/)
    .map((l) => l.trim())
    .filter(
      (l) =>
        l.length > 3 &&
        l.length < 90 &&
        (/^(chapter|part|section|unit|module|appendix)\b/i.test(l) ||
          /^\d+(\.\d+)*[\s.)-]+\S/.test(l) ||
          /^[A-Z][A-Za-z' ,:-]{4,60}$/.test(l)),
    )
    .slice(0, 250)
    .join("\n");
}

function useBookState() {
  const runEmbed = useServerFn(embedTexts);
  const runDetect = useServerFn(detectStructure);
  const runExplain = useServerFn(explainTopic);
  const runGenerate = useServerFn(generateQuestions);
  const runEvaluate = useServerFn(evaluateAnswers);
  const runBeginUpload = useServerFn(beginBookUpload);
  const runSaveTopics = useServerFn(saveBookTopics);
  const runStoreChunks = useServerFn(storeChunkBatch);
  const runFinishUpload = useServerFn(finishBookUpload);
  const runUploadStatus = useServerFn(getUploadStatus);
  const runLoadBook = useServerFn(loadBook);
  const runRecordEvent = useServerFn(recordEvent);
  const runSaveAssessment = useServerFn(saveAssessment);
  const runGradeAssessment = useServerFn(gradeAssessment);

  const [stage, setStage] = useState<Stage>("idle");
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [book, setBook] = useState<Book | null>(null);
  const [topics, setTopics] = useState<TopicNode[]>([]);

  const [selectedLearning, setSelectedLearning] = useState<string[]>([]);
  const [activeTopic, setActiveTopic] = useState<string | null>(null);
  const [chat, setChat] = useState<ChatTurn[]>([]);
  const [asking, setAsking] = useState(false);
  const [askError, setAskError] = useState<string | null>(null);

  const [selectedEval, setSelectedEval] = useState<string[]>([]);
  const [questionCount, setQuestionCount] = useState(10);
  const [difficulty, setDifficulty] = useState<Difficulty>("medium");
  const [questions, setQuestions] = useState<Question[]>([]);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [building, setBuilding] = useState(false);
  const [grading, setGrading] = useState(false);
  const [evaluation, setEvaluation] = useState<Evaluation | null>(null);
  const [testError, setTestError] = useState<string | null>(null);

  const bookRef = useRef<Book | null>(null);
  bookRef.current = book;
  const savedRef = useRef(false);
  savedRef.current = saved;
  const assessmentIdRef = useRef<string | null>(null);
  const lastFileRef = useRef<File | null>(null);

  /* ------------------------------ processing ------------------------------ */

  const processFile = useCallback(
    async (file: File) => {
      setError(null);
      setSaveError(null);
      setSaved(false);
      setEvaluation(null);
      setQuestions([]);
      setChat([]);
      setSelectedLearning([]);
      setSelectedEval([]);
      setActiveTopic(null);
      setStage("reading");
      setProgress(2);
      lastFileRef.current = file;

      try {
        const doc = await parseDocument(file);
        setProgress(12);

        // Resume the same book row when the exact same file is retried.
        const checkpoint = readCheckpoint();
        const resuming =
          checkpoint &&
          checkpoint.fileName === file.name &&
          checkpoint.fileSize === file.size;
        const bookId = resuming ? checkpoint.bookId : uid();

        let chunks = chunkDocument(bookId, doc);
        if (chunks.length > MAX_CHUNKS) {
          const step = chunks.length / MAX_CHUNKS;
          chunks = Array.from(
            { length: MAX_CHUNKS },
            (_, i) => chunks[Math.floor(i * step)]!,
          );
        }

        const fallbackTitle = file.name.replace(/\.[^.]+$/, "");
        writeCheckpoint({
          bookId,
          fileName: file.name,
          fileSize: file.size,
          title: fallbackTitle,
        });

        setStage("structuring");
        setProgress(18);

        // Reserve the book row (quota check happens here, before any AI work)
        // while the structure model runs — the two don't depend on each other.
        const head = doc.pages
          .slice(0, 14)
          .map((p) => p.text)
          .join("\n");
        const [begin, structure] = await Promise.all([
          runBeginUpload({
            data: {
              id: bookId,
              title: fallbackTitle,
              fileName: file.name,
              fileType: doc.fileType,
              pageCount: doc.pages.length,
              totalChunks: chunks.length,
            },
          }),
          runDetect({
            data: {
              head,
              sampleHeadings: headingCandidates(doc.fullText.slice(0, 200000)),
              fileName: file.name,
            },
          }),
        ]);

        const chapters: Chapter[] = (structure.chapters ?? [])
          .filter((c: { title: string }) => c.title?.trim())
          .map((c: { number: string | null; title: string; subtopics: string[] }) => ({
            id: uid(),
            number: c.number ?? null,
            title: c.title.trim(),
            subtopics: (c.subtopics ?? [])
              .filter(Boolean)
              .map((s: string) => ({ id: uid(), title: String(s).trim() })),
          }));
        const flat = flattenTopics(chapters);
        assignChunksToTopics(chunks, flat);

        const title = structure.title?.trim() || fallbackTitle;
        const hasIndex = Boolean(structure.hasIndex && chapters.length);
        await runSaveTopics({
          data: {
            bookId,
            title,
            hasIndex,
            topics: flat.map((t) => ({
              id: t.id,
              title: t.title,
              chapterTitle: t.chapterTitle,
              isChapter: t.isChapter,
              manual: Boolean(t.manual),
            })),
          },
        });

        setStage("indexing");
        setProgress(25);

        // Each batch is embedded AND stored in a single server round-trip, and
        // several batches run at once — this is where the time used to go.
        const batches: { start: number; slice: typeof chunks }[] = [];
        for (let i = 0; i < chunks.length; i += BATCH) {
          batches.push({ start: i, slice: chunks.slice(i, i + BATCH) });
        }
        const alreadyDone = begin.resumed ? begin.processedChunks : 0;
        let done = alreadyDone;
        const total = chunks.length || 1;
        setProgress(25 + Math.round((done / total) * 70));

        const queue = batches.filter((b) => b.start + b.slice.length > alreadyDone);
        let cursor = 0;
        let failure: unknown = null;

        const worker = async () => {
          while (cursor < queue.length && !failure) {
            const batch = queue[cursor++]!;
            for (let attempt = 0; ; attempt++) {
              try {
                const { vectors } = await runStoreChunks({
                  data: {
                    bookId,
                    startIndex: batch.start,
                    chunks: batch.slice.map((c) => ({
                      text: c.text,
                      page: c.page,
                      kind: c.kind,
                      chapterTitle: c.chapterTitle,
                      topicId: c.topicId,
                      topicTitle: c.topicTitle,
                    })),
                  },
                });
                batch.slice.forEach((c, n) => (c.embedding = vectors[n]));
                done += batch.slice.length;
                setProgress(25 + Math.round((done / total) * 70));
                break;
              } catch (e) {
                if (attempt >= 2) {
                  failure = e;
                  break;
                }
                await new Promise((r) => setTimeout(r, 600 * (attempt + 1)));
              }
            }
          }
        };
        await Promise.all(
          Array.from({ length: Math.min(CONCURRENCY, queue.length || 1) }, worker),
        );

        if (failure) {
          await runFinishUpload({
            data: {
              bookId,
              status: "failed",
              processedChunks: done,
              error:
                failure instanceof Error ? failure.message : "Indexing failed",
            },
          }).catch(() => undefined);
          throw failure;
        }

        const nextBook: Book = {
          id: bookId,
          title,
          fileType: doc.fileType,
          fileName: file.name,
          pageCount: doc.pages.length,
          hasIndex,
          chapters,
          chunks,
        };

        setStage("saving");
        setProgress(97);
        await runFinishUpload({
          data: { bookId, status: "ready", processedChunks: done, error: null },
        });
        setSaved(true);
        clearCheckpoint();
        void runRecordEvent({
          data: {
            bookId,
            topicId: null,
            kind: "book_uploaded",
            label: `Uploaded “${title}”`,
            meta: { pages: nextBook.pageCount, topics: flat.length },
          },
        }).catch(() => undefined);

        setBook(nextBook);
        setTopics(flat);
        setProgress(100);
        setStage("ready");
      } catch (e) {
        setError(
          e instanceof ParseError
            ? e.message
            : e instanceof Error
              ? e.message
              : "We couldn't process this file. Please try again.",
        );
        setStage("error");
      }
    },
    [
      runBeginUpload,
      runDetect,
      runFinishUpload,
      runRecordEvent,
      runSaveTopics,
      runStoreChunks,
    ],
  );

  /** Retry the last file without asking the user to pick it again. */
  const retryUpload = useCallback(() => {
    const file = lastFileRef.current;
    if (file) void processFile(file);
  }, [processFile]);

  /**
   * After a refresh, surface an upload that never finished so the user can
   * resume it (already-indexed passages are kept) or discard it.
   */
  const [pendingUpload, setPendingUpload] = useState<{
    title: string;
    fileName: string;
    percent: number;
  } | null>(null);

  useEffect(() => {
    const cp = readCheckpoint();
    if (!cp) return;
    let cancelled = false;
    void runUploadStatus({ data: { bookId: cp.bookId } })
      .then((res) => {
        if (cancelled) return;
        const b = res.book;
        if (!b || b.status === "ready") {
          clearCheckpoint();
          return;
        }
        setPendingUpload({
          title: b.title ?? cp.title,
          fileName: cp.fileName,
          percent: b.total_chunks
            ? Math.min(99, Math.round((b.processed_chunks / b.total_chunks) * 100))
            : 0,
        });
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [runUploadStatus]);

  const dismissPendingUpload = useCallback(() => {
    clearCheckpoint();
    setPendingUpload(null);
  }, []);



  /** Reopen a book already saved in the library (no re-upload / re-embedding). */
  const openSavedBook = useCallback(
    async (bookId: string) => {
      setError(null);
      setSaveError(null);
      setEvaluation(null);
      setQuestions([]);
      setChat([]);
      setSelectedLearning([]);
      setSelectedEval([]);
      setActiveTopic(null);
      setStage("reading");
      setProgress(30);
      try {
        const res = await runLoadBook({ data: { bookId } });
        const flat: TopicNode[] = res.topics.map((t) => ({
          id: t.id,
          title: t.title,
          chapterId: t.id,
          chapterTitle: t.chapter_title ?? "",
          isChapter: t.is_chapter,
          manual: t.manual,
        }));
        const chunks = res.chunks.map((c) => {
          let embedding: number[] | undefined;
          if (c.embedding) {
            try {
              const parsed =
                typeof c.embedding === "string"
                  ? (JSON.parse(c.embedding) as number[])
                  : (c.embedding as unknown as number[]);
              if (Array.isArray(parsed)) embedding = parsed;
            } catch {
              embedding = undefined;
            }
          }
          return {
            id: c.id,
            bookId,
            text: c.text,
            page: c.page ?? 0,
            kind: (c.kind === "slide" ? "slide" : "page") as "page" | "slide",
            offset: c.sort_order,
            chapterTitle: c.chapter_title,
            topicId: c.topic_id,
            topicTitle: c.topic_title,
            embedding,
          };
        });
        setBook({
          id: res.book.id,
          title: res.book.title,
          fileType: res.book.file_type ?? "",
          fileName: res.book.file_name ?? "",
          pageCount: res.book.page_count,
          hasIndex: res.book.has_index,
          chapters: [],
          chunks,
        });
        setTopics(flat);
        setSaved(true);
        setProgress(100);
        setStage("ready");
      } catch (e) {
        setError(e instanceof Error ? e.message : "Couldn't open that book.");
        setStage("error");
      }
    },
    [runLoadBook],
  );

  const reset = useCallback(() => {
    setStage("idle");
    setBook(null);
    setTopics([]);
    setChat([]);
    setQuestions([]);
    setEvaluation(null);
    setSelectedEval([]);
    setSelectedLearning([]);
    setActiveTopic(null);
    setError(null);
    setSaveError(null);
    setSaved(false);
    assessmentIdRef.current = null;
  }, []);


  /* --------------------------- manual topic entry -------------------------- */

  const addManualTopics = useCallback(
    (raw: string) => {
      const current = bookRef.current;
      if (!current) return { added: [] as string[], missing: [] as string[] };
      const wanted = raw
        .split(/[,\n;]/)
        .map((t) => t.trim())
        .filter(Boolean);
      const added: string[] = [];
      const missing: string[] = [];
      const newTopics: TopicNode[] = [];

      for (const t of wanted) {
        const hits = findManualTopic(current.chunks, t);
        if (!hits.length) {
          missing.push(t);
          continue;
        }
        const id = uid();
        newTopics.push({
          id,
          title: t,
          chapterId: id,
          chapterTitle: "My topics",
          isChapter: true,
          manual: true,
        });
        hits.forEach((h) => {
          if (!h.chunk.topicId) {
            h.chunk.topicId = id;
            h.chunk.topicTitle = t;
            h.chunk.chapterTitle = "My topics";
          }
        });
        added.push(t);
      }
      if (newTopics.length) {
        setTopics((prev) => [...prev, ...newTopics]);
        setSelectedLearning((prev) => [...prev, ...newTopics.map((t) => t.id)]);
      }
      return { added, missing };
    },
    [],
  );

  /* -------------------------------- retrieval ------------------------------ */

  const retrieveFor = useCallback(
    async (query: string, topicIds: string[], k = 8) => {
      const current = bookRef.current;
      if (!current) return { context: "", sources: [] };
      const { vectors } = await runEmbed({ data: { texts: [query] } });
      const chapterTitles = topics
        .filter((t) => topicIds.includes(t.id))
        .map((t) => t.chapterTitle);
      const hits = retrieve(current.chunks, vectors[0]!, {
        topicIds,
        chapterTitles,
        k,
        queryText: query,
      });
      return {
        context: contextBlock(hits),
        sources: hits.slice(0, 4).map((h) => ({
          page: h.chunk.page,
          kind: h.chunk.kind,
          chapterTitle: h.chunk.chapterTitle,
        })),
      };
    },
    [runEmbed, topics],
  );

  /* --------------------------------- asking -------------------------------- */

  const ask = useCallback(
    async (question: string) => {
      const current = bookRef.current;
      const topic = topics.find((t) => t.id === activeTopic);
      if (!current || !topic || !question.trim()) return;
      setAsking(true);
      setAskError(null);
      setChat((c) => [
        ...c,
        { role: "user", content: question, topicId: topic.id },
      ]);
      try {
        const { context, sources } = await retrieveFor(
          `${topic.chapterTitle} ${topic.title}. ${question}`,
          [topic.id],
          8,
        );
        const history = chat
          .filter((c) => c.topicId === topic.id)
          .slice(-4)
          .map((c) => ({ role: c.role, content: c.content }));
        const { answer } = await runExplain({
          data: {
            bookTitle: current.title,
            topicTitle: topic.title,
            chapterTitle: topic.chapterTitle,
            question,
            context,
            history,
          },
        });
        setChat((c) => [
          ...c,
          { role: "assistant", content: answer, topicId: topic.id, sources },
        ]);
        if (savedRef.current) {
          void runRecordEvent({
            data: {
              bookId: current.id,
              topicId: topic.manual ? null : topic.id,
              kind: "topic_studied",
              label: `Studied “${topic.title}”`,
              meta: { question },
            },
          }).catch(() => undefined);
        }

      } catch (e) {
        setAskError(e instanceof Error ? e.message : "The AI couldn't answer.");
        setChat((c) => c.slice(0, -1));
      } finally {
        setAsking(false);
      }
    },
    [activeTopic, chat, retrieveFor, runExplain, runRecordEvent, topics],
  );


  /* ------------------------------- assessment ------------------------------ */

  const buildTest = useCallback(async () => {
    const current = bookRef.current;
    if (!current || !selectedEval.length) return;
    setBuilding(true);
    setTestError(null);
    setEvaluation(null);
    setAnswers({});
    try {
      const chosen = topics.filter((t) => selectedEval.includes(t.id));
      const payload = [];
      for (const t of chosen) {
        const { context } = await retrieveFor(
          `${t.chapterTitle} ${t.title}`,
          [t.id],
          6,
        );
        payload.push({
          id: t.id,
          title: t.title,
          chapterTitle: t.chapterTitle,
          context,
        });
      }
      const res = await runGenerate({
        data: {
          bookTitle: current.title,
          count: questionCount,
          difficulty,
          topics: payload,
        },
      });
      const byId = new Map(payload.map((p) => [p.id, p]));
      const qs: Question[] = (res.questions ?? [])
        .slice(0, questionCount)
        .map((q) => {
          const t =
            topics.find((x) => x.id === q.topicId) ?? chosen[0]!;
          const d = (["easy", "medium", "difficult"] as Difficulty[]).includes(
            q.difficulty,
          )
            ? q.difficulty
            : difficulty;
          return {
            id: uid(),
            prompt: q.prompt,
            type: (q.type as Question["type"]) ?? "conceptual",
            difficulty: d,
            topicId: t.id,
            topicTitle: t.title,
            chapterTitle: t.chapterTitle,
            options: q.type === "mcq" ? (q.options ?? undefined) : undefined,
            maxScore: q.maxScore || (d === "easy" ? 5 : d === "medium" ? 8 : 12),
            expectedConcepts: q.expectedConcepts ?? [],
            context: byId.get(t.id)?.context.slice(0, 3000) ?? "",
          };
        });
      if (!qs.length) throw new Error("The AI returned no questions.");
      setQuestions(qs);
      assessmentIdRef.current = null;
      if (savedRef.current) {
        try {
          const { assessmentId } = await runSaveAssessment({
            data: {
              bookId: current.id,
              difficulty,
              questions: qs.map((q) => ({
                id: q.id,
                topicId: q.topicId,
                topicTitle: q.topicTitle,
                chapterTitle: q.chapterTitle,
                prompt: q.prompt,
                type: q.type,
                difficulty: q.difficulty,
                options: q.options ?? null,
                maxScore: q.maxScore,
                expectedConcepts: q.expectedConcepts,
                context: q.context,
              })),
            },
          });
          assessmentIdRef.current = assessmentId;
        } catch {
          assessmentIdRef.current = null;
        }
      }
    } catch (e) {
      setTestError(
        e instanceof Error ? e.message : "Couldn't build the assessment.",
      );
    } finally {
      setBuilding(false);
    }
  }, [
    difficulty,
    questionCount,
    retrieveFor,
    runGenerate,
    runSaveAssessment,
    selectedEval,
    topics,
  ]);


  const submitTest = useCallback(async () => {
    const current = bookRef.current;
    if (!current || !questions.length) return;
    setGrading(true);
    setTestError(null);
    try {
      const res = await runEvaluate({
        data: {
          bookTitle: current.title,
          difficulty,
          items: questions.map((q) => ({
            id: q.id,
            prompt: q.prompt,
            type: q.type,
            difficulty: q.difficulty,
            topicTitle: q.topicTitle,
            chapterTitle: q.chapterTitle,
            expectedConcepts: q.expectedConcepts,
            context: q.context,
            answer: answers[q.id] ?? "",
            maxScore: q.maxScore,
          })),
        },
      });

      const results = questions.map((q) => {
        const r = res.results?.find((x) => x.id === q.id);
        const score = Math.max(0, Math.min(q.maxScore, Number(r?.score ?? 0)));
        return {
          id: q.id,
          score,
          maxScore: q.maxScore,
          verdict:
            r?.verdict ??
            (score / q.maxScore >= 0.75
              ? "strong"
              : score / q.maxScore >= 0.4
                ? "partial"
                : "weak"),
          whyLost: r?.whyLost ?? "",
          correctIdea: r?.correctIdea ?? "",
        } as Evaluation["results"][number];
      });

      const total = results.reduce((s, r) => s + r.score, 0);
      const max = results.reduce((s, r) => s + r.maxScore, 0) || 1;

      const pct = (ids: string[]) => {
        const rs = results.filter((r) => ids.includes(r.id));
        if (!rs.length) return null;
        const t = rs.reduce((s, r) => s + r.score, 0);
        const m = rs.reduce((s, r) => s + r.maxScore, 0) || 1;
        return Math.round((t / m) * 100);
      };

      const topicIds = [...new Set(questions.map((q) => q.topicId))];
      const topicScores = topicIds.map((id) => {
        const qs = questions.filter((q) => q.topicId === id);
        return {
          topicId: id,
          topicTitle: qs[0]!.topicTitle,
          percent: pct(qs.map((q) => q.id)) ?? 0,
        };
      });

      const difficultyScores = (["easy", "medium", "difficult"] as Difficulty[])
        .map((d) => {
          const qs = questions.filter((q) => q.difficulty === d);
          const p = pct(qs.map((q) => q.id));
          return p === null ? null : { difficulty: d, percent: p };
        })
        .filter(Boolean) as Evaluation["difficultyScores"];

      const evaluationResult: Evaluation = {
        overall: Math.round((total / max) * 100),
        summary: res.summary ?? "",
        results,
        topicScores,
        difficultyScores,
        understoodWell: res.understoodWell ?? [],
        revisit: res.revisit ?? [],
        recommendations: res.recommendations ?? [],
        weakTopicIds: topicScores.filter((t) => t.percent < 65).map((t) => t.topicId),
      };
      setEvaluation(evaluationResult);

      // Persist the graded assessment so mastery + progress update.
      const assessmentId = assessmentIdRef.current;
      if (assessmentId) {
        try {
          await runGradeAssessment({
            data: {
              assessmentId,
              evaluation: {
                overall: evaluationResult.overall,
                summary: evaluationResult.summary,
                understoodWell: evaluationResult.understoodWell,
                revisit: evaluationResult.revisit,
                recommendations: evaluationResult.recommendations,
                topicScores: evaluationResult.topicScores,
                difficultyScores: evaluationResult.difficultyScores.map((d) => ({
                  difficulty: d.difficulty,
                  percent: d.percent,
                })),
              },
              answers: results.map((r) => ({
                id: r.id,
                answer: answers[r.id] ?? "",
                score: r.score,
                verdict: r.verdict,
                whyLost: r.whyLost,
                correctIdea: r.correctIdea,
              })),
            },
          });
          void runRecordEvent({
            data: {
              bookId: current.id,
              topicId: null,
              kind: "assessment_graded",
              label: `Scored ${evaluationResult.overall}% on a test`,
              meta: { questions: questions.length, difficulty },
            },
          }).catch(() => undefined);
        } catch {
          // Grading persisted-state failure shouldn't hide the user's results.
        }
      }
    } catch (e) {
      setTestError(
        e instanceof Error ? e.message : "Couldn't evaluate your answers.",
      );
    } finally {
      setGrading(false);
    }
  }, [
    answers,
    difficulty,
    questions,
    runEvaluate,
    runGradeAssessment,
    runRecordEvent,
  ]);


  const studyWeakTopics = useCallback(() => {
    if (!evaluation) return;
    const weak = evaluation.weakTopicIds.length
      ? evaluation.weakTopicIds
      : evaluation.topicScores
          .slice()
          .sort((a, b) => a.percent - b.percent)
          .slice(0, 1)
          .map((t) => t.topicId);
    setSelectedLearning((prev) => [...new Set([...prev, ...weak])]);
    setActiveTopic(weak[0] ?? null);
  }, [evaluation]);

  const toggle = (
    setter: React.Dispatch<React.SetStateAction<string[]>>,
    id: string,
  ) =>
    setter((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );

  return {
    stage,
    progress,
    error,
    saveError,
    saved,
    book,
    topics,
    processFile,
    retryUpload,
    pendingUpload,
    dismissPendingUpload,
    openSavedBook,
    reset,

    addManualTopics,
    selectedLearning,
    setSelectedLearning,
    toggleLearning: (id: string) => toggle(setSelectedLearning, id),
    activeTopic,
    setActiveTopic,
    chat,
    ask,
    asking,
    askError,
    selectedEval,
    toggleEval: (id: string) => toggle(setSelectedEval, id),
    setSelectedEval,
    questionCount,
    setQuestionCount,
    difficulty,
    setDifficulty,
    questions,
    setQuestions,
    answers,
    setAnswers,
    building,
    grading,
    evaluation,
    setEvaluation,
    testError,
    buildTest,
    submitTest,
    studyWeakTopics,
  };
}

export function BookProvider({ children }: { children: ReactNode }) {
  const value = useBookState();
  const memo = useMemo(() => value, [value]);
  return <BookCtx.Provider value={memo}>{children}</BookCtx.Provider>;
}

export function useBook() {
  const ctx = useContext(BookCtx);
  if (!ctx) throw new Error("useBook must be used inside BookProvider");
  return ctx;
}
