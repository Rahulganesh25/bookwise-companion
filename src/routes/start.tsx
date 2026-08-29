import { useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { MarketingShell } from "@/components/MarketingShell";
import { cn } from "@/lib/utils";
import type { PlanId } from "@/lib/plans";

type Search = { plan?: PlanId };

export const Route = createFileRoute("/start")({
  validateSearch: (search: Record<string, unknown>): Search => {
    const plan = search['plan'];
    return plan === "free" || plan === "reader" || plan === "deep_reader"
      ? { plan }
      : {};
  },
  head: () => ({
    meta: [
      { title: "Get started — BookCognitio" },
      {
        name: "description",
        content:
          "Answer four quick questions so BookCognitio can shape explanations and tests around how you read.",
      },
      { property: "og:title", content: "Get started — BookCognitio" },
      {
        property: "og:description",
        content: "Tell us how you read and we'll tune your study loop.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: StartPage,
});

const QUESTIONS = [
  {
    key: "goal",
    q: "What are you mainly reading for?",
    options: [
      "Work or professional skills",
      "Exams or a course",
      "Personal growth",
      "Research or deep study",
    ],
  },
  {
    key: "problem",
    q: "What usually goes wrong?",
    options: [
      "I forget most of it",
      "I never finish the book",
      "I can't apply what I read",
      "I don't know if I understood it",
    ],
  },
  {
    key: "depth",
    q: "How deeply do you want to study?",
    options: [
      "Skim the key ideas",
      "Chapter by chapter",
      "Every topic, thoroughly",
    ],
  },
  {
    key: "pace",
    q: "How many books do you get through in a month?",
    options: ["1–2", "3–5", "6 or more"],
  },
  {
    key: "profession",
    q: "Which profession are you currently in?",
    options: [
      "Student",
      "Software / engineering",
      "Sales or marketing",
      "Founder or manager",
      "Researcher or academic",
      "Healthcare",
      "Finance or law",
      "Something else",
    ],
  },
] as const;


function StartPage() {
  const navigate = useNavigate();
  const { plan } = Route.useSearch();
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});

  const current = QUESTIONS[step]!;
  const total = QUESTIONS.length;

  const pick = (value: string) => {
    const next = { ...answers, [current.key]: value };
    setAnswers(next);
    if (step + 1 < total) {
      setStep(step + 1);
      return;
    }
    if (typeof window !== "undefined") {
      sessionStorage.setItem(
        "bc_onboarding",
        JSON.stringify({ answers: next, plan: plan ?? "free" }),
      );
    }
    void navigate({ to: "/auth", search: { next: "/onboarding" } });
  };

  return (
    <MarketingShell>
      <main className="bg-gradient-to-b from-highlight/12 via-background to-background">
        <div className="mx-auto w-full max-w-2xl px-4 pb-24 pt-14 sm:pt-20">
          <div className="mb-8 flex items-center gap-3">
            {step > 0 ? (
              <button
                onClick={() => setStep(step - 1)}
                className="rounded-full border border-border p-2"
                aria-label="Back"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
            ) : null}
            <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-secondary">
              <div
                className="h-full rounded-full bg-highlight transition-all"
                style={{ width: `${((step + 1) / total) * 100}%` }}
              />
            </div>
            <span className="text-xs font-semibold text-muted-foreground">
              {step + 1}/{total}
            </span>
          </div>

          <h1 className="text-3xl leading-tight sm:text-4xl">{current.q}</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            This shapes how your explanations and tests are written.
          </p>

          <div className="mt-7 grid gap-3">
            {current.options.map((o) => (
              <button
                key={o}
                onClick={() => pick(o)}
                className={cn(
                  "group flex items-center justify-between rounded-2xl border border-border bg-card px-5 py-4 text-left transition-all hover:border-foreground/30 hover:shadow-sm",
                  answers[current.key] === o && "border-foreground/40",
                )}
              >
                <span className="text-base">{o}</span>
                <ArrowRight className="h-4 w-4 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
              </button>
            ))}
          </div>
        </div>
      </main>
    </MarketingShell>
  );
}
