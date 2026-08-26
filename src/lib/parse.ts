// Browser-side document text extraction.
// Supported: PDF, DOC/DOCX, TXT, MD, EPUB, FB2, MOBI/AZW/AZW3 (DRM-free only).

export type ParsedPage = { page: number; text: string; kind: "page" | "slide" };

export type ParsedDoc = {
  pages: ParsedPage[];
  fullText: string;
  fileType: string;
};

export class ParseError extends Message {}

const SUPPORTED = [
  "pdf",
  "doc",
  "docx",
  "txt",
  "md",
  "markdown",
  "epub",
  "mobi",
  "azw",
  "azw3",
  "fb2",
  "ppt",
  "pptx",
];

export const SUPPORTED_LABEL =
  "PDF, Word (.doc/.docx), TXT, Markdown, EPUB, FB2, MOBI/AZW/AZW3";

export function extOf(name: string) {
  return (name.split(".").pop() ?? "").toLowerCase();
}

export function isSupported(name: string) {
  return SUPPORTED.includes(extOf(name));
}

/* ---------------------------------- PDF ---------------------------------- */

async function parsePdf(file: File): Promise<ParsedPage[]> {
  const pdfjs = await import("pdfjs-dist");
  const workerUrl = (await import("pdfjs-dist/build/pdf.worker.min.mjs?url"))
    .default;
  pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;

  const buf = await file.arrayBuffer();
  const doc = await pdfjs.getDocument({ data: buf }).promise;
  const pages: ParsedPage[] = [];
  for (let i = 1; i <= doc.numPages; i++) {
    const page = await doc.getPage(i);
    const content = await page.getTextContent();
    const text = content.items
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      .map((it: any) => ("str" in it ? it.str : ""))
      .join(" ")
      .replace(/\s+/g, " ")
      .trim();
    pages.push({ page: i, text, kind: "page" });
  }
  return pages;
}

/* --------------------------------- PPTX ---------------------------------- */

async function parsePptx(file: File): Promise<ParsedPage[]> {
  const JSZip = (await import("jszip")).default;
  const zip = await JSZip.loadAsync(await file.arrayBuffer());
  const slideFiles = Object.keys(zip.files)
    .filter((p) => /^ppt\/slides\/slide\d+\.xml$/.test(p))
    .sort(
      (a, b) =>
        Number(a.match(/slide(\d+)/)![1]) - Number(b.match(/slide(\d+)/)![1]),
    );
  if (!slideFiles.length)
    throw new ParseError(
      "We couldn't find readable content in this presentation.",
    );

  const pages: ParsedPage[] = [];
  for (let i = 0; i < slideFiles.length; i++) {
    const xml = await zip.file(slideFiles[i]!)!.async("string");
    const text = (xml.match(/<a:t>[\s\S]*?<\/a:t>/g) ?? [])
      .map((m) => m.replace(/<\/?a:t>/g, ""))
      .join(" ")
      .replace(/\s+/g, " ")
      .trim();
    pages.push({ page: i + 1, text, kind: "slide" });
  }
  return pages;
}

/* -------------------------------- DOC/DOCX -------------------------------- */

async function parseDocx(file: File): Promise<ParsedPage[]> {
  const mammoth = await import("mammoth");
  const buf = await file.arrayBuffer();
  let text = "";
  try {
    const res = await mammoth.extractRawText({ arrayBuffer: buf });
    text = res.value;
  } catch {
    throw new ParseError(
      "We couldn't read this Word file. Legacy .doc files sometimes need to be re-saved as .docx.",
    );
  }
  if (!text.trim()) {
    throw new ParseError("This Word document doesn't contain readable text.");
  }
  return splitPlain(text);
}

/* ---------------------------------- EPUB ---------------------------------- */

function stripHtml(html: string) {
  return html
    .replace(/<(script|style)[\s\S]*?<\/\1>/gi, " ")
    .replace(/<\/(p|div|h[1-6]|li|br|section)>/gi, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&#(\d+);/g, (_, d) => String.fromCharCode(Number(d)))
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

async function parseEpub(file: File): Promise<ParsedPage[]> {
  const JSZip = (await import("jszip")).default;
  let zip;
  try {
    zip = await JSZip.loadAsync(await file.arrayBuffer());
  } catch {
    throw new ParseError("This EPUB file appears to be corrupted.");
  }
  if (
    Object.keys(zip.files).some((p) =>
      /META-INF\/(encryption|rights)\.xml/i.test(p),
    )
  ) {
    throw new ParseError(
      "This EPUB is DRM-protected, so its text can't be extracted. Please upload a DRM-free copy.",
    );
  }

  // Read the spine order from the OPF so chapters come out in reading order.
  let order: string[] = [];
  const opfPath = Object.keys(zip.files).find((p) => /\.opf$/i.test(p));
  if (opfPath) {
    const opf = await zip.file(opfPath)!.async("string");
    const base = opfPath.includes("/")
      ? opfPath.slice(0, opfPath.lastIndexOf("/") + 1)
      : "";
    const manifest = new Map<string, string>();
    for (const m of opf.match(/<item\b[^>]*>/gi) ?? []) {
      const id = m.match(/id="([^"]+)"/i)?.[1];
      const href = m.match(/href="([^"]+)"/i)?.[1];
      if (id && href) manifest.set(id, base + decodeURIComponent(href));
    }
    for (const s of opf.match(/<itemref\b[^>]*>/gi) ?? []) {
      const idref = s.match(/idref="([^"]+)"/i)?.[1];
      const href = idref ? manifest.get(idref) : undefined;
      if (href && zip.file(href)) order.push(href);
    }
  }
  if (!order.length) {
    order = Object.keys(zip.files)
      .filter((p) => /\.(x?html|htm)$/i.test(p))
      .sort();
  }
  if (!order.length)
    throw new ParseError("We couldn't find readable chapters in this EPUB.");

  const pages: ParsedPage[] = [];
  let n = 1;
  for (const path of order) {
    const html = await zip.file(path)!.async("string");
    const text = stripHtml(html);
    if (!text) continue;
    // Split long chapters so retrieval keeps useful page-level granularity.
    for (const part of chunkText(text, 3000)) {
      pages.push({ page: n++, text: part, kind: "page" });
    }
  }
  return pages;
}

/* ---------------------------------- FB2 ----------------------------------- */

async function parseFb2(file: File): Promise<ParsedPage[]> {
  const xml = await file.text();
  const body = xml.match(/<body[\s\S]*?<\/body>/i)?.[0] ?? xml;
  const text = stripHtml(body);
  if (!text.trim())
    throw new ParseError("We couldn't find readable text in this FB2 file.");
  return splitPlain(text);
}

/* --------------------------- MOBI / AZW / AZW3 ---------------------------- */

/** PalmDOC (LZ77 variant) decompression used by MOBI records. */
function palmDocDecompress(input: Uint8Array): Uint8Array {
  const out: number[] = [];
  let i = 0;
  while (i < input.length) {
    const b = input[i++]!;
    if (b === 0) out.push(0);
    else if (b >= 1 && b <= 8) {
      for (let j = 0; j < b && i < input.length; j++) out.push(input[i++]!);
    } else if (b <= 0x7f) out.push(b);
    else if (b >= 0xc0) {
      out.push(32, b ^ 0x80);
    } else {
      const b2 = input[i++]!;
      const pair = (b << 8) | b2;
      const dist = (pair >> 3) & 0x07ff;
      const len = (pair & 7) + 3;
      const start = out.length - dist;
      if (start < 0) break;
      for (let j = 0; j < len; j++) out.push(out[start + j] ?? 32);
    }
  }
  return new Uint8Array(out);
}

async function parseMobi(file: File): Promise<ParsedPage[]> {
  const buf = new Uint8Array(await file.arrayBuffer());
  const view = new DataView(buf.buffer);
  const magic = new TextDecoder("latin1").decode(buf.slice(60, 68));
  if (!/BOOKMOBI|TEXtREAd/.test(magic)) {
    throw new ParseError(
      "This file isn't a readable MOBI/AZW book. Kindle files bought from a store are usually DRM-protected — please upload a DRM-free copy or a PDF/EPUB.",
    );
  }
  const recCount = view.getUint16(76);
  const offsets: number[] = [];
  for (let i = 0; i < recCount; i++) {
    offsets.push(view.getUint32(78 + i * 8));
  }
  offsets.push(buf.length);

  const rec0 = buf.slice(offsets[0]!, offsets[1]!);
  const r0 = new DataView(rec0.buffer, rec0.byteOffset, rec0.byteLength);
  const compression = r0.getUint16(0);
  const textRecords = r0.getUint16(8);
  const encryption = r0.getUint16(12);
  if (encryption !== 0) {
    throw new ParseError(
      "This book is DRM-protected, so its text can't be extracted. Please upload a DRM-free copy.",
    );
  }
  if (compression !== 1 && compression !== 2) {
    throw new ParseError(
      "This Kindle file uses a compression format we can't read. Please upload an EPUB or PDF instead.",
    );
  }

  const parts: Uint8Array[] = [];
  for (let i = 1; i <= textRecords && i + 1 < offsets.length; i++) {
    const raw = buf.slice(offsets[i]!, offsets[i + 1]!);
    parts.push(compression === 2 ? palmDocDecompress(raw) : raw);
  }
  const total = parts.reduce((s, p) => s + p.length, 0);
  const joined = new Uint8Array(total);
  let at = 0;
  for (const p of parts) {
    joined.set(p, at);
    at += p.length;
  }
  const html = new TextDecoder("utf-8", { fatal: false }).decode(joined);
  const text = stripHtml(html);
  if (text.replace(/\s/g, "").length < 200) {
    throw new ParseError(
      "We couldn't extract readable text from this Kindle file. Please upload a DRM-free EPUB or PDF.",
    );
  }
  return splitPlain(text);
}

/* --------------------------------- plain --------------------------------- */

function chunkText(text: string, size: number) {
  const out: string[] = [];
  for (let i = 0; i < text.length; i += size) out.push(text.slice(i, i + size));
  return out;
}

function splitPlain(text: string): ParsedPage[] {
  return chunkText(text, 3000).map((t, i) => ({
    page: i + 1,
    text: t,
    kind: "page" as const,
  }));
}

/* -------------------------------- dispatch ------------------------------- */

export async function parseDocument(file: File): Promise<ParsedDoc> {
  const ext = extOf(file.name);
  if (!isSupported(file.name)) {
    throw new ParseError(
      `This file type isn't supported. Please upload ${SUPPORTED_LABEL}.`,
    );
  }

  let pages: ParsedPage[];
  if (ext === "pdf") pages = await parsePdf(file);
  else if (ext === "pptx" || ext === "ppt") pages = await parsePptx(file);
  else if (ext === "docx" || ext === "doc") pages = await parseDocx(file);
  else if (ext === "epub") pages = await parseEpub(file);
  else if (ext === "fb2") pages = await parseFb2(file);
  else if (ext === "mobi" || ext === "azw" || ext === "azw3")
    pages = await parseMobi(file);
  else pages = splitPlain(await file.text());

  pages = pages.filter((p) => p.text.trim().length > 0);
  const fullText = pages.map((p) => p.text).join("\n\n");
  if (fullText.replace(/\s/g, "").length < 200) {
    throw new ParseError(
      "We couldn't find readable content in this file. Text-based books work best — scanned images can't be read.",
    );
  }
  return { pages, fullText, fileType: ext };
}
