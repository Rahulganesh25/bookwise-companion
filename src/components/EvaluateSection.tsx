import { Loader2, Sparkles, Wand2 } from "lucide-react";
import { Panel, SectionShell } from "./Section";
import { TopicPicker } from "./TopicSelector";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { useBook } from "@/lib/book-store";
import type { Difficulty } from "@/lib/types";

const DIFFS: { id: Difficulty; label: string; blurb: string }[] = [
  { id: "easy", label: "Easy", blurb: "One concept or formula, direct application" },
  { id: "medium", label: "Medium", blurb: "2–3 steps, interpretation, combining concepts" },
  {
    id: "difficult",
    label: "Difficult",
    blurb: "Multiple concepts, complex reasoning, uncertainty",
  },
];

const TYPE_LABEL: Record<string, string> = {
  conceptual: "Conceptual",
  application: "Application",
  scenario: "Real-world scenario",
  aptitude: "Aptitude / calculation",
  analytical: "Analytical",
  mcq: "Multiple choice",
};

export function EvaluateSection() {
  const {
    book,
    selectedEval,
    toggleEval,
    questionCount,
    setQuestionCount,
    difficulty,
    setDifficulty,
    questions,
    answers,
    setAnswers,
    building,
    grading,
    buildTest,
    submitTest,
    testError,
    evaluation,
  } = useBook();

  if (!book) return null;

  return (
    <SectionShell
      id="evaluate"
      eyebrow="Step 4"
      title="Test your understanding"
      description="Build a custom assessment from the exact topics you studied. Questions are generated from your book, not from generic knowledge."
    >
      <Panel>
        <p className="text-sm font-semibold">Select topics for evaluation</p>
        <div className="mt-3">
          <TopicPicker selected={selectedEval} onToggle={toggleEval} compact />
        </div>

        <div className="mt-6 grid gap-5 sm:grid-cols-2">
          <div>
            <label className="text-sm font-semibold" htmlFor="qcount">
              Number of questions
            </label>
            <div className="mt-2 flex flex-wrap gap-2">
              {[5, 10, 15, 20, 25].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setQuestionCount(n)}
                  className={`rounded-full border px-4 py-2 text-sm ${
                    questionCount === n
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-card hover:bg-accent"
                  }`}
                >
                  {n}
                </button>
              ))}
            </div>
            <Input id="qcount" type="hidden" value={questionCount} readOnly />
          </div>

          <div>
            <p className="text-sm font-semibold">Difficulty</p>
            <div className="mt-2 space-y-2">
              {DIFFS.map((d) => (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => setDifficulty(d.id)}
                  className={`w-full rounded-2xl border p-3 text-left ${
                    difficulty === d.id
                      ? "border-highlight bg-highlight/15"
                      : "border-border bg-card hover:bg-accent"
                  }`}
                >
                  <span className="block text-sm font-medium">{d.label}</span>
                  <span className="block text-xs text-muted-foreground">{d.blurb}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        <Button
          size="lg"
          className="mt-6 w-full rounded-full"
          disabled={!selectedEval.length || building}
          onClick={() => void buildTest()}
        >
          {building ? <Loader2 className="animate-spin" /> : <Wand2 />}
          {building ? "Building your assessment…" : "Build my assessment"}
        </Button>
        {testError && !questions.length ? (
          <p className="mt-3 text-sm text-destructive">{testError}</p>
        ) : null}
      </Panel>

      {questions.length && !evaluation ? (
        <div className="mt-8 space-y-4">
          <p className="text-sm text-muted-foreground">
            {questions.length} questions · write your reasoning, not just a short answer.
          </p>
          {questions.map((q, i) => (
            <Panel key={q.id}>
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="rounded-full bg-surface px-2.5 py-1 font-medium">
                  Q{i + 1}
                </span>
                <span className="rounded-full bg-surface px-2.5 py-1">
                  {TYPE_LABEL[q.type] ?? q.type}
                </span>
                <span className="rounded-full bg-highlight/25 px-2.5 py-1 capitalize">
                  {q.difficulty}
                </span>
                <span className="text-muted-foreground">
                  {q.chapterTitle !== q.topicTitle ? `${q.chapterTitle} → ` : ""}
                  {q.topicTitle}
                </span>
                <span className="ml-auto text-muted-foreground">{q.maxScore} marks</span>
              </div>
              <p className="mt-3 font-medium leading-relaxed">{q.prompt}</p>

              {q.options?.length ? (
                <div className="mt-4 space-y-2">
                  {q.options.map((o) => (
                    <button
                      key={o}
                      type="button"
                      onClick={() => setAnswers((a) => ({ ...a, [q.id]: o }))}
                      className={`w-full rounded-xl border px-4 py-3 text-left text-sm ${
                        answers[q.id] === o
                          ? "border-primary bg-primary/10"
                          : "border-border hover:bg-accent"
                      }`}
                    >
                      {o}
                    </button>
                  ))}
                </div>
              ) : (
                <Textarea
                  value={answers[q.id] ?? ""}
                  onChange={(e) =>
                    setAnswers((a) => ({ ...a, [q.id]: e.target.value }))
                  }
                  placeholder={
                    q.type === "aptitude"
                      ? "Show your working and final answer..."
                      : "Write what you understand..."
                  }
                  className="mt-4 min-h-32 rounded-2xl bg-background"
                />
              )}
            </Panel>
          ))}

          <Button
            size="lg"
            className="w-full rounded-full"
            disabled={grading}
            onClick={() => void submitTest()}
          >
            {grading ? <Loader2 className="animate-spin" /> : <Sparkles />}
            {grading ? "Evaluating your answers…" : "Submit for AI evaluation"}
          </Button>
          {testError ? <p className="text-sm text-destructive">{testError}</p> : null}
        </div>
      ) : null}
    </SectionShell>
  );
}
