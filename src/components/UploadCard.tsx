import { useRef, useState } from "react";
import { FileUp, Loader2, RotateCcw, Sparkles } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Panel } from "./Section";
import { Button } from "@/components/ui/button";
import { useBook } from "@/lib/book-store";
import { isSupported } from "@/lib/parse";
import { getPlanUsage } from "@/lib/library.functions";

const STAGE_LABEL: Record<string, string> = {
  reading: "Reading your book…",
  structuring: "Finding chapters and topics…",
  indexing: "Building your book knowledge base…",
  saving: "Saving it to your library…",
};

export function UploadCard() {
  const {
    stage,
    progress,
    error,
    saveError,
    processFile,
    retryUpload,
    pendingUpload,
    dismissPendingUpload,
    book,
    reset,
  } = useBook();
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const fetchUsage = useServerFn(getPlanUsage);
  const usage = useQuery({ queryKey: ["plan-usage"], queryFn: () => fetchUsage() });
  const quotaReached = usage.data ? usage.data.remaining <= 0 : false;

  const busy =
    stage === "reading" ||
    stage === "structuring" ||
    stage === "indexing" ||
    stage === "saving";

  const handle = (file?: File | null) => {
    if (!file) return;
    if (quotaReached) {
      setLocalError(
        "You've used all the books included in your plan this month. Upgrade to add more.",
      );
      return;
    }
    if (!isSupported(file.name)) {
      setLocalError(
        "This file type isn't supported. Please upload PDF, PPT, PPTX, TXT, or Markdown.",
      );
      return;
    }
    setLocalError(null);
    void processFile(file);
  };


  return (
    <Panel>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-semibold">Book file</p>
        {usage.data ? (
          <p className="text-xs text-muted-foreground">
            {usage.data.used}/{usage.data.limit} books this month ·{" "}
            <Link to="/plan" className="underline">
              {usage.data.plan === "free"
                ? "Free"
                : usage.data.plan === "reader"
                  ? "Reader"
                  : "Deep Reader"}{" "}
              plan
            </Link>
          </p>
        ) : null}
      </div>



      {pendingUpload && !busy && stage !== "ready" ? (
        <div className="mt-3 rounded-2xl border border-highlight/40 bg-surface p-4 text-sm">
          <p className="font-medium">
            “{pendingUpload.title}” stopped at {pendingUpload.percent}% last time.
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            Choose {pendingUpload.fileName} again to carry on from where it stopped —
            nothing already indexed is repeated.
          </p>
          <div className="mt-3 flex gap-2">
            <Button
              size="sm"
              className="rounded-full"
              onClick={() => inputRef.current?.click()}
            >
              Resume upload
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="rounded-full"
              onClick={dismissPendingUpload}
            >
              Discard
            </Button>
          </div>
        </div>
      ) : null}

      {busy ? (
        <div className="mt-3 rounded-2xl bg-surface p-8 text-center">
          <Loader2 className="mx-auto h-6 w-6 animate-spin text-primary" />
          <p className="mt-3 font-medium">{STAGE_LABEL[stage]}</p>
          <div className="mx-auto mt-4 h-2 w-full max-w-sm overflow-hidden rounded-full bg-background">
            <div
              className="h-full rounded-full bg-highlight transition-all duration-500"
              style={{ width: `${progress}%` }}
            />
          </div>
          <p className="mt-3 text-xs text-muted-foreground">
            Large books take a little longer — you can keep this tab open.
          </p>
        </div>
      ) : book && stage === "ready" ? (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-surface p-5">
          <div className="min-w-0">
            <p className="truncate text-base font-semibold">{book.title}</p>
            <p className="mt-1 text-xs text-muted-foreground">
              {book.fileType.toUpperCase()} · {book.pageCount}{" "}
              {book.fileType === "pptx" || book.fileType === "ppt" ? "slides" : "pages"} ·{" "}
              {book.chunks.length} indexed passages ·{" "}
              {book.hasIndex ? `${book.chapters.length} chapters detected` : "no index detected"}
            </p>
          </div>
          <Button variant="outline" size="sm" className="rounded-full" onClick={reset}>
            <RotateCcw /> Upload another
          </Button>
        </div>
      ) : (
        <div
          role="button"
          tabIndex={0}
          onClick={() => inputRef.current?.click()}
          onKeyDown={(e) => e.key === "Enter" && inputRef.current?.click()}
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            handle(e.dataTransfer.files?.[0]);
          }}
          className={`mt-3 cursor-pointer rounded-2xl bg-surface p-10 text-center transition-colors ${
            dragging ? "ring-2 ring-highlight" : "hover:bg-accent"
          }`}
        >
          <FileUp className="mx-auto h-6 w-6 text-muted-foreground" />
          <p className="mt-3 font-semibold">
            Choose a PDF, PowerPoint, TXT or Markdown file
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            Text-based PDFs and PowerPoint decks work best
          </p>
        </div>
      )}

      <input
        ref={inputRef}
        type="file"
        accept=".pdf,.ppt,.pptx,.txt,.md,.markdown"
        className="hidden"
        onChange={(e) => handle(e.target.files?.[0])}
      />

      {(localError || error) && !busy ? (
        <div className="mt-4 rounded-2xl border border-destructive/30 bg-destructive/5 p-4 text-sm">
          <p className="font-medium text-destructive">{localError ?? error}</p>
          {quotaReached ? (
            <Link
              to="/plan"
              className="mt-3 inline-block rounded-full bg-primary px-4 py-2 text-xs font-medium text-primary-foreground no-underline"
            >
              See plans
            </Link>
          ) : (
            <div className="mt-3 flex gap-2">
              <Button
                size="sm"
                className="rounded-full"
                onClick={() => retryUpload()}
              >
                Retry
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="rounded-full"
                onClick={() => inputRef.current?.click()}
              >
                Try another file
              </Button>
            </div>
          )}
        </div>
      ) : null}

      {saveError && !busy ? (
        <p className="mt-4 rounded-2xl border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">
          {saveError} You can still study this book now, but it won't appear in your
          library.
        </p>
      ) : null}


      {!book && !busy ? (
        <p className="mt-5 flex items-center gap-2 text-xs text-muted-foreground">
          <Sparkles className="h-3.5 w-3.5" />
          Business, marketing, programming, maths, science, finance, psychology — any
          text-based subject works.
        </p>
      ) : null}
    </Panel>
  );
}
