// Browser-side document text extraction (PDF / PPTX / TXT / MD).

export type ParsedPage = { page: number; text: string; kind: "page" | "slide" };

export type ParsedDoc = {
  pages: ParsedPage[];
  fullText: string;
  fileType: string;
};

export class ParseError extends Error {}

const SUPPORTED = ["pdf", "ppt", "pptx", "txt", "md", "markdown"];

export function extOf(name: string) {
  return (name.split(".").pop() ?? "").toLowerCase();
}

export function isSupported(name: string) {
  return SUPPORTED.includes(extOf(name));
}

async function parsePdf(file: File): Promise<ParsedPage[]> {
  const pdfjs = await import("pdfjs-dist");
  // Use the bundled worker so no CDN dependency is needed.
  const workerUrl = (
    await import("pdfjs-dist/build/pdf.worker.min.mjs?url")
  ).default;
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

function splitPlain(text: string): ParsedPage[] {
  const CHARS = 3000;
  const pages: ParsedPage[] = [];
  for (let i = 0, p = 1; i < text.length; i += CHARS, p++) {
    pages.push({ page: p, text: text.slice(i, i + CHARS), kind: "page" });
  }
  return pages;
}

export async function parseDocument(file: File): Promise<ParsedDoc> {
  const ext = extOf(file.name);
  if (!isSupported(file.name)) {
    throw new ParseError(
      "This file type isn't supported. Please upload PDF, PPT, PPTX, TXT, or Markdown.",
    );
  }

  let pages: ParsedPage[];
  if (ext === "pdf") pages = await parsePdf(file);
  else if (ext === "pptx" || ext === "ppt") pages = await parsePptx(file);
  else pages = splitPlain(await file.text());

  pages = pages.filter((p) => p.text.trim().length > 0);
  const fullText = pages.map((p) => p.text).join("\n\n");
  if (fullText.replace(/\s/g, "").length < 200) {
    throw new ParseError(
      "We couldn't find readable content in this file. Text-based PDFs and decks work best.",
    );
  }
  return { pages, fullText, fileType: ext };
}
