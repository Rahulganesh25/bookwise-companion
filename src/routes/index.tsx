import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Check, ListTree, Quote, ScanText, Target } from "lucide-react";
import { MarketingShell } from "@/components/MarketingShell";
import { PLANS } from "@/lib/plans";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "BookCognitio — find out what you actually understood" },
      {
        name: "description",
        content:
          "Upload any book, study it topic by topic with answers grounded in its own pages, then get scored on how well you can apply it.",
      },
      {
        property: "og:title",
        content: "BookCognitio — find out what you actually understood",
      },
      {
        property: "og:description",
        content:
          "AI reads your book, explains the topics you pick, answers your doubts and evaluates your understanding.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: LandingPage,
});

const STEPS = [
  {
    icon: ScanText,
    t: "Upload the book",
    d: "PDF, Word, text, Markdown, EPUB or a DRM-free ebook. We read the whole thing, not a summary of it.",
  },
  {
    icon: ListTree,
    t: "Pick your topics",
    d: "We detect the index and chapters, then turn them into topics you can study one at a time.",
  },
  {
    icon: Quote,
    t: "Learn from its own pages",
    d: "Every explanation and doubt answer is retrieved from the passages of the topic you selected.",
  },
  {
    icon: Target,
    t: "Get evaluated",
    d: "Conceptual, applied and scenario questions, marked on meaning — with a topic-wise revision plan.",
  },
];

function LandingPage() {
  return (
    <MarketingShell>
      <main>
        <section className="bg-gradient-to-b from-highlight/12 via-background to-background">
          <div className="mx-auto w-full max-w-3xl px-4 pb-10 pt-16 sm:pt-24">
            <p className="mb-4 text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">
              AI book learning & evaluation
            </p>
            <h1 className="text-4xl leading-[1.08] sm:text-6xl">
              You finished the book. But{" "}
              <span className="mark-highlight">did you understand it?</span>
            </h1>
            <p className="mt-5 max-w-2xl text-base text-muted-foreground sm:text-lg">
              BookCognitio reads your book, explains the topics you choose using its
              actual pages, clears your doubts, and then tests whether you can apply
              any of it.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link
                to="/start"
                className="flex items-center gap-2 rounded-full bg-primary px-6 py-3 text-sm font-medium text-primary-foreground no-underline"
              >
                Start free <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/pricing"
                className="rounded-full border border-border px-6 py-3 text-sm font-medium no-underline hover:bg-secondary"
              >
                See pricing
              </Link>
            </div>
            <p className="mt-4 text-xs text-muted-foreground">
              2 books a month free · no card needed
            </p>
          </div>
        </section>

        <section className="mx-auto w-full max-w-6xl px-4 py-16">
          <h2 className="max-w-xl text-3xl leading-tight sm:text-4xl">
            Reading isn't the problem. Retaining is.
          </h2>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map((s, i) => (
              <div key={s.t} className="rounded-3xl border border-border bg-card p-5">
                <s.icon className="h-5 w-5 text-highlight-foreground" />
                <p className="mt-4 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Step {i + 1}
                </p>
                <p className="mt-1 text-lg">{s.t}</p>
                <p className="mt-2 text-sm text-muted-foreground">{s.d}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="border-y border-border bg-secondary/40">
          <div className="mx-auto grid w-full max-w-6xl gap-8 px-4 py-16 md:grid-cols-2">
            <div>
              <h2 className="text-3xl leading-tight sm:text-4xl">
                No hallucinated summaries.
              </h2>
              <p className="mt-4 text-muted-foreground">
                Generic AI chat rewrites what it half-remembers about your book.
                BookCognitio indexes your upload and retrieves the exact passages
                behind each topic before it writes a word — so explanations match the
                author, not the internet.
              </p>
              <ul className="mt-6 space-y-2.5 text-sm">
                {[
                  "Chapter and topic detection from the book's own index",
                  "Passage-level retrieval for every explanation and doubt",
                  "Semantic marking that rewards understanding, not keywords",
                  "Topic-wise mastery you can watch improve",
                ].map((f) => (
                  <li key={f} className="flex gap-2">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-highlight-foreground" />
                    <span>{f}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="rounded-3xl border border-border bg-card p-6">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Sample result
              </p>
              <p className="mt-3 text-5xl">72%</p>
              <p className="mt-1 text-sm text-muted-foreground">
                overall understanding · 12 questions
              </p>
              <div className="mt-6 space-y-3">
                {[
                  ["Objection handling", 88],
                  ["Discovery questions", 74],
                  ["Negotiation levers", 41],
                ].map(([t, v]) => (
                  <div key={t as string}>
                    <div className="mb-1 flex justify-between text-sm">
                      <span>{t}</span>
                      <span className="font-semibold">{v}%</span>
                    </div>
                    <div className="h-1.5 overflow-hidden rounded-full bg-secondary">
                      <div
                        className="h-full rounded-full bg-highlight"
                        style={{ width: `${v}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
              <p className="mt-5 rounded-xl bg-secondary/60 p-3 text-sm text-muted-foreground">
                Revisit <span className="text-foreground">Negotiation levers</span> —
                you recall the terms but not when to trade them.
              </p>
            </div>
          </div>
        </section>

        <section className="mx-auto w-full max-w-6xl px-4 py-16">
          <div className="mb-8 text-center">
            <h2 className="text-3xl leading-tight sm:text-4xl">Simple plans</h2>
            <p className="mt-2 text-muted-foreground">
              Start free. Upgrade when you're reading more.
            </p>
          </div>
          <div className="grid gap-4 md:grid-cols-3">
            {PLANS.map((p) => (
              <div
                key={p.id}
                className={cn(
                  "flex flex-col rounded-3xl border bg-card p-6",
                  p.featured
                    ? "border-foreground/25 shadow-md ring-1 ring-highlight/40"
                    : "border-border",
                )}
              >
                <h3 className="text-2xl">{p.name}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{p.tagline}</p>
                <p className="mt-4 flex items-baseline gap-1.5">
                  <span className="text-4xl">{p.price}</span>
                  <span className="text-sm text-muted-foreground">{p.cadence}</span>
                </p>
                <p className="mt-4 flex-1 text-sm text-muted-foreground">
                  {p.booksPerMonth} books per month
                </p>
                <Link
                  to="/start"
                  search={{ plan: p.id }}
                  className={cn(
                    "mt-6 rounded-xl px-4 py-2.5 text-center text-sm font-medium no-underline",
                    p.featured
                      ? "bg-primary text-primary-foreground"
                      : "border border-border hover:bg-secondary",
                  )}
                >
                  {p.cta}
                </Link>
              </div>
            ))}
          </div>
        </section>

        <section className="border-t border-border">
          <div className="mx-auto w-full max-w-3xl px-4 py-20 text-center">
            <h2 className="text-3xl leading-tight sm:text-5xl">
              Stop guessing whether it stuck.
            </h2>
            <p className="mx-auto mt-4 max-w-lg text-muted-foreground">
              Upload the book you're halfway through and find out in ten minutes.
            </p>
            <Link
              to="/start"
              className="mt-8 inline-flex items-center gap-2 rounded-full bg-primary px-7 py-3.5 text-sm font-medium text-primary-foreground no-underline"
            >
              Start free <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </section>
      </main>
    </MarketingShell>
  );
}
