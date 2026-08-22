import type { Chapter, Chunk, ParsedTocResult, TopicNode } from "./types-helpers";
import type { ParsedDoc } from "./parse";

export type { ParsedTocResult };

const CHUNK_CHARS = 1100;
const OVERLAP = 150;

export function chunkDocument(bookId: string, doc: ParsedDoc): Chunk[] {
  const chunks: Chunk[] = [];
  let offset = 0;
  let n = 0;
  for (const page of doc.pages) {
    const text = page.text;
    if (text.length <= CHUNK_CHARS) {
      chunks.push(mk(bookId, n++, text, page, offset));
      offset += text.length + 2;
      continue;
    }
    for (let i = 0; i < text.length; i += CHUNK_CHARS - OVERLAP) {
      const slice = text.slice(i, i + CHUNK_CHARS);
      if (slice.trim().length < 40) continue;
      chunks.push(mk(bookId, n++, slice, page, offset + i));
    }
    offset += text.length + 2;
  }
  return chunks;
}

function mk(
  bookId: string,
  n: number,
  text: string,
  page: { page: number; kind: "page" | "slide" },
  offset: number,
): Chunk {
  return {
    id: `${bookId}-c${n}`,
    bookId,
    text: text.trim(),
    page: page.page,
    kind: page.kind,
    offset,
    chapterTitle: null,
    topicId: null,
    topicTitle: null,
  };
}

function norm(s: string) {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9 ]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** Flatten chapters into selectable topic nodes. */
export function flattenTopics(chapters: Chapter[]): TopicNode[] {
  const out: TopicNode[] = [];
  for (const ch of chapters) {
    if (ch.subtopics.length === 0) {
      out.push({
        id: ch.id,
        title: ch.title,
        chapterId: ch.id,
        chapterTitle: ch.title,
        isChapter: true,
      });
    } else {
      for (const st of ch.subtopics) {
        out.push({
          id: st.id,
          title: st.title,
          chapterId: ch.id,
          chapterTitle: ch.title,
          isChapter: false,
        });
      }
    }
  }
  return out;
}

/**
 * Assign each chunk to the topic whose heading most recently appeared in the
 * document body — this preserves the chapter/topic -> source-location link.
 */
export function assignChunksToTopics(chunks: Chunk[], topics: TopicNode[]) {
  const headingHits: { idx: number; topic: TopicNode }[] = [];
  const normChunks = chunks.map((c) => norm(c.text));

  for (const t of topics) {
    const target = norm(t.title);
    if (target.length < 4) continue;
    let bestIdx = -1;
    // Prefer the first occurrence past the first 3% of the doc (skip the TOC).
    const skip = Math.floor(chunks.length * 0.03);
    for (let i = skip; i < normChunks.length; i++) {
      if (normChunks[i]!.includes(target)) {
        bestIdx = i;
        break;
      }
    }
    if (bestIdx === -1) {
      // token overlap fallback
      const tokens = target.split(" ").filter((w) => w.length > 3);
      let best = 0;
      for (let i = skip; i < normChunks.length; i++) {
        const hit = tokens.filter((w) => normChunks[i]!.includes(w)).length;
        if (tokens.length && hit / tokens.length > best) {
          best = hit / tokens.length;
          bestIdx = i;
        }
      }
      if (best < 0.6) bestIdx = -1;
    }
    if (bestIdx >= 0) headingHits.push({ idx: bestIdx, topic: t });
  }

  headingHits.sort((a, b) => a.idx - b.idx);
  let cursor = 0;
  for (let i = 0; i < headingHits.length; i++) {
    const start = headingHits[i]!.idx;
    const end = i + 1 < headingHits.length ? headingHits[i + 1]!.idx : chunks.length;
    for (let c = start; c < end; c++) {
      chunks[c]!.topicId = headingHits[i]!.topic.id;
      chunks[c]!.topicTitle = headingHits[i]!.topic.title;
      chunks[c]!.chapterTitle = headingHits[i]!.topic.chapterTitle;
    }
    cursor = end;
  }
  void cursor;
  return chunks;
}

export function cosine(a: number[], b: number[]) {
  let dot = 0;
  let na = 0;
  let nb = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i]! * b[i]!;
    na += a[i]! * a[i]!;
    nb += b[i]! * b[i]!;
  }
  return dot / (Math.sqrt(na) * Math.sqrt(nb) + 1e-8);
}

export type Retrieved = { chunk: Chunk; score: number };

/**
 * Topic-aware retrieval: chunks belonging to the active topic (and its
 * chapter) are scored with a strong boost, so the context sent to the model is
 * scoped to what the learner selected rather than the whole book.
 */
export function retrieve(
  chunks: Chunk[],
  queryEmbedding: number[],
  opts: {
    topicIds?: string[];
    chapterTitles?: string[];
    k?: number;
    queryText?: string;
  } = {},
): Retrieved[] {
  const k = opts.k ?? 8;
  const topicSet = new Set(opts.topicIds ?? []);
  const chapterSet = new Set(opts.chapterTitles ?? []);
  const qTokens = norm(opts.queryText ?? "")
    .split(" ")
    .filter((w) => w.length > 3);

  const scored: Retrieved[] = chunks
    .filter((c) => c.embedding)
    .map((c) => {
      let s = cosine(c.embedding!, queryEmbedding);
      if (topicSet.size) {
        if (c.topicId && topicSet.has(c.topicId)) s += 0.28;
        else if (c.chapterTitle && chapterSet.has(c.chapterTitle)) s += 0.12;
        else s -= 0.05;
      }
      if (qTokens.length) {
        const t = norm(c.text);
        const lex = qTokens.filter((w) => t.includes(w)).length / qTokens.length;
        s += lex * 0.06;
      }
      return { chunk: c, score: s };
    });

  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, k);
}

/** Keyword-based location of a manually entered topic inside the book. */
export function findManualTopic(chunks: Chunk[], topic: string) {
  const tokens = norm(topic)
    .split(" ")
    .filter((w) => w.length > 2);
  if (!tokens.length) return [];
  const hits = chunks
    .map((c) => {
      const t = norm(c.text);
      const score = tokens.filter((w) => t.includes(w)).length / tokens.length;
      return { chunk: c, score };
    })
    .filter((h) => h.score >= 0.6)
    .sort((a, b) => b.score - a.score);
  return hits.slice(0, 12);
}

export function contextBlock(items: Retrieved[]) {
  return items
    .map(
      (r, i) =>
        `[${i + 1}] (${r.chunk.kind} ${r.chunk.page}${
          r.chunk.chapterTitle ? ` — ${r.chunk.chapterTitle}` : ""
        })\n${r.chunk.text}`,
    )
    .join("\n\n");
}
