import { useEffect, useRef, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { AppShell, PageHead } from "@/components/AppShell";
import { BookProvider, useBook } from "@/lib/book-store";
import { UploadCard } from "@/components/UploadCard";
import { SavedBooksCard } from "@/components/SavedBooksCard";
import { listBooks } from "@/lib/library.functions";
import { TopicsSection } from "@/components/TopicSelector";
import { LearnSection } from "@/components/LearnSection";
import { EvaluateSection } from "@/components/EvaluateSection";
import { ResultsSection } from "@/components/ResultsSection";

export const Route = createFileRoute("/_authenticated/study")({
  validateSearch: (search: Record<string, unknown>) => ({
    book: typeof search['book'] === "string" ? (search['book'] as string) : undefined,
    new: search['new'] === true || search['new'] === "true" ? true : undefined,
  }),
  head: () => ({
    meta: [
      { title: "Study a book — BookCognitio" },
      {
        name: "description",
        content:
          "Upload a book, pick the topics you care about, get explanations grounded in its own pages and test what you understood.",
      },
      { property: "og:title", content: "Study a book — BookCognitio" },
      {
        property: "og:description",
        content: "Upload, learn topic by topic, then get evaluated.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => (
    <BookProvider>
      <StudyPage />
    </BookProvider>
  ),
});

function StudyPage() {
  const { book, stage, openSavedBook } = useBook();
  const { book: bookId, new: forceUpload } = Route.useSearch();
  const openedRef = useRef<string | null>(null);
  const autoRef = useRef(false);
  const [wantsUpload, setWantsUpload] = useState(Boolean(forceUpload));
  const navigate = useNavigate();

  const fetchBooks = useServerFn(listBooks);
  const saved = useQuery({ queryKey: ["books"], queryFn: () => fetchBooks() });
  const savedBooks = saved.data?.books ?? [];

  useEffect(() => {
    if (!bookId || openedRef.current === bookId) return;
    openedRef.current = bookId;
    void openSavedBook(bookId);
  }, [bookId, openSavedBook]);

  // No book chosen: open the most recently studied one instead of showing an
  // empty upload box (the book lives in the account, not on this device).
  useEffect(() => {
    if (bookId || wantsUpload || forceUpload || autoRef.current || !savedBooks.length) return;
    autoRef.current = true;
    const sorted = [...savedBooks].sort((a, b) =>
      String(b.last_studied_at ?? b.created_at).localeCompare(
        String(a.last_studied_at ?? a.created_at),
      ),
    );
    const next = sorted[0];
    if (next) void navigate({ to: "/study", search: { book: next.id, new: undefined }, replace: true });
  }, [bookId, wantsUpload, forceUpload, savedBooks, navigate]);

  const showUpload = wantsUpload || !bookId;

  return (
    <AppShell>
      <PageHead
        eyebrow="Study"
        title="Upload a book. Find out what you actually understood."
        description="PDF, Word, plain text, Markdown, EPUB and DRM-free ebook files are supported."
      />


      <div className="mx-auto grid w-full max-w-3xl gap-4 px-4 py-8">
        {showUpload ? <UploadCard /> : null}
        <SavedBooksCard
          currentBookId={bookId}
          compact={!showUpload}
          {...(showUpload
            ? {}
            : {
                onUploadInstead: () => {
                  autoRef.current = true;
                  setWantsUpload(true);
                  void navigate({ to: "/study", search: { book: undefined, new: true } });
                },
              })}
        />
      </div>


      {book && stage === "ready" ? (
        <>
          <TopicsSection />
          <LearnSection />
          <EvaluateSection />
          <ResultsSection />
        </>
      ) : (
        <div className="mx-auto w-full max-w-3xl px-4 pb-16">
          <div className="grid gap-4 sm:grid-cols-3">
            {[
              {
                t: "Topics, not chat",
                d: "We detect the book's index and turn chapters into selectable study topics.",
              },
              {
                t: "Answers from your book",
                d: "Every explanation retrieves the passages of the topic you selected.",
              },
              {
                t: "Real evaluation",
                d: "Custom tests, semantic AI marking, topic-wise scores and a revision plan.",
              },
            ].map((f) => (
              <div key={f.t} className="rounded-2xl border border-border bg-card p-5">
                <p className="font-semibold">{f.t}</p>
                <p className="mt-1.5 text-sm text-muted-foreground">{f.d}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </AppShell>
  );
}
