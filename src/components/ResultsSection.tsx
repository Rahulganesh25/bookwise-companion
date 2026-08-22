import { BookOpen, MessageSquare, RefreshCw, Sparkles } from "lucide-react";
import { Bar, Panel, SectionShell } from "./Section";
import { Button } from "@/components/ui/button";
import { useBook } from "@/lib/book-store";

export function ResultsSection() {
  const {
    evaluation,
    questions,
    setEvaluation,
    setQuestions,
    setAnswers,
    studyWeakTopics,
    submitTest,
    buildTest,
    grading,
  } = useBook();

  if (!evaluation) return null;

  const band =
    evaluation.overall >= 80
      ? "Strong understanding"
      : evaluation.overall >= 60
        ? "Solid, with gaps"
        : evaluation.overall >= 40
          ? "Partial understanding"
          : "Needs revision";

  const goLearn = () => {
    studyWeakTopics();
    setTimeout(
      () => document.getElementById("learn")?.scrollIntoView({ behavior: "smooth" }),
      60,
    );
  };

  return (
    <SectionShell
      id="results"
      eyebrow="Step 5"
      title="Your understanding"
      description={evaluation.summary}
    >
      <Panel className="text-center">
        <p className="font-display text-6xl sm:text-7xl">{evaluation.overall}%</p>
        <p className="mt-1 text-sm font-medium text-muted-foreground">{band}</p>
        <p className="mt-1 text-xs text-muted-foreground">
          {evaluation.results.reduce((s, r) => s + r.score, 0)} /{" "}
          {evaluation.results.reduce((s, r) => s + r.maxScore, 0)} marks
        </p>
      </Panel>

      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <Panel>
          <p className="text-sm font-semibold">Topic performance</p>
          <div className="mt-4 space-y-4">
            {evaluation.topicScores.map((t) => (
              <div key={t.topicId}>
                <div className="mb-1.5 flex justify-between gap-3 text-sm">
                  <span className="truncate">{t.topicTitle}</span>
                  <span className="tabular-nums text-muted-foreground">{t.percent}%</span>
                </div>
                <Bar percent={t.percent} />
              </div>
            ))}
          </div>
        </Panel>
        <Panel>
          <p className="text-sm font-semibold">Difficulty performance</p>
          <div className="mt-4 space-y-4">
            {evaluation.difficultyScores.map((d) => (
              <div key={d.difficulty}>
                <div className="mb-1.5 flex justify-between text-sm">
                  <span className="capitalize">{d.difficulty}</span>
                  <span className="tabular-nums text-muted-foreground">{d.percent}%</span>
                </div>
                <Bar percent={d.percent} />
              </div>
            ))}
          </div>
        </Panel>
      </div>

      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <List title="What you understood well" items={evaluation.understoodWell} />
        <List title="Concepts to revisit" items={evaluation.revisit} />
      </div>

      {evaluation.recommendations.length ? (
        <Panel className="mt-5">
          <p className="text-sm font-semibold">Recommended revision</p>
          <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
            {evaluation.recommendations.map((r, i) => (
              <li key={i} className="flex gap-2">
                <BookOpen className="mt-0.5 h-4 w-4 shrink-0 text-highlight" />
                <span>{r}</span>
              </li>
            ))}
          </ul>
        </Panel>
      ) : null}

      <Panel className="mt-5">
        <p className="text-sm font-semibold">Why you lost marks</p>
        <div className="mt-4 space-y-4">
          {evaluation.results.map((r, i) => {
            const q = questions.find((x) => x.id === r.id);
            return (
              <div key={r.id} className="rounded-2xl bg-surface p-4">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="font-medium">Q{i + 1}</span>
                  <span
                    className={`rounded-full px-2 py-0.5 capitalize ${
                      r.verdict === "strong"
                        ? "bg-highlight/30"
                        : r.verdict === "partial"
                          ? "bg-accent"
                          : "bg-destructive/15 text-destructive"
                    }`}
                  >
                    {r.verdict}
                  </span>
                  <span className="ml-auto tabular-nums text-muted-foreground">
                    {r.score}/{r.maxScore}
                  </span>
                </div>
                {q ? <p className="mt-2 text-sm font-medium">{q.prompt}</p> : null}
                {r.whyLost ? (
                  <p className="mt-2 text-sm text-muted-foreground">{r.whyLost}</p>
                ) : null}
                {r.correctIdea ? (
                  <p className="mt-2 text-sm">
                    <span className="font-medium">Key idea: </span>
                    {r.correctIdea}
                  </p>
                ) : null}
              </div>
            );
          })}
        </div>
      </Panel>

      <div className="mt-6 flex flex-wrap gap-3">
        <Button className="rounded-full" onClick={goLearn}>
          <Sparkles /> Study weak topics
        </Button>
        <Button
          variant="outline"
          className="rounded-full"
          disabled={grading}
          onClick={() => {
            setEvaluation(null);
            setAnswers({});
            void submitTest;
          }}
        >
          <RefreshCw /> Retake assessment
        </Button>
        <Button
          variant="outline"
          className="rounded-full"
          onClick={() => {
            setEvaluation(null);
            setQuestions([]);
            setAnswers({});
            void buildTest;
            document.getElementById("evaluate")?.scrollIntoView({ behavior: "smooth" });
          }}
        >
          Create new test
        </Button>
        <Button variant="outline" className="rounded-full" onClick={goLearn}>
          <MessageSquare /> Ask AI about weak topics
        </Button>
      </div>
    </SectionShell>
  );
}

function List({ title, items }: { title: string; items: string[] }) {
  return (
    <Panel>
      <p className="text-sm font-semibold">{title}</p>
      {items.length ? (
        <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
          {items.map((s, i) => (
            <li key={i}>• {s}</li>
          ))}
        </ul>
      ) : (
        <p className="mt-3 text-sm text-muted-foreground">—</p>
      )}
    </Panel>
  );
}
