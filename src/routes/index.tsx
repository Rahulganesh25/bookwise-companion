import { createFileRoute } from "@tanstack/react-router";
import { BookProvider, useBook } from "@/lib/book-store";
import { UploadCard } from "@/components/UploadCard";
import { TopicsSection } from "@/components/TopicSelector";
import { LearnSection } from "@/components/LearnSection";
import { EvaluateSection } from "@/components/EvaluateSection";
import { ResultsSection } from "@/components/ResultsSection";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "BookMind — AI book learning, doubts and evaluation" },
      {
        name: "description",
        content:
          "Upload any book, get topic-by-topic AI explanations from its own pages, then test how well you can actually apply what you learned.",
      },
      {
        property: "og:title",
        content: "BookMind — AI book learning, doubts and evaluation",
      },
      {
        property: "og:description",
        content:
          "Upload a book. Learn topic by topic with book-grounded AI answers, then get scored on what you understood.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: () => (
    <BookProvider>
      <Page />
    </BookProvider>
  ),
});

function Page() {
  const { book, stage } = useBook();

  return (
    <main className="min-h-screen">
      <div className="bg-gradient-to-b from-highlight/12 via-background to-background">
        <div className="mx-auto w-full max-w-3xl px-4 pb-4 pt-14 sm:pt-20">
          <p className="mb-4 text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">
            Step 1 · Upload
          </p>
          <h1 className="text-4xl leading-[1.08] sm:text-6xl">
            Upload a book. Find out{" "}
            <span className="mark-highlight">what you actually understood.</span>
          </h1>
          <p className="mt-5 max-w-2xl text-base text-muted-foreground sm:text-lg">
            AI reads your book, helps you understand specific topics, answers your
            doubts, and evaluates how well you can apply what you learned.
          </p>
        </div>
      </div>

      <div className="mx-auto w-full max-w-3xl px-4 pb-4">
        <UploadCard />
      </div>

      {book && stage === "ready" ? (
        <>
          <TopicsSection />
          <LearnSection />
          <EvaluateSection />
          <ResultsSection />
        </>
      ) : (
        <div className="mx-auto w-full max-w-3xl px-4 py-14">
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
                d: "Custom tests, semantic AI marking, topic-wise scores and revision plan.",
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
    </main>
  );
}
