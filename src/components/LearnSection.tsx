import { useState } from "react";
import ReactMarkdown from "react-markdown";
import { Loader2, MessageCircleQuestion, Send } from "lucide-react";
import { Panel, SectionShell } from "./Section";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useBook } from "@/lib/book-store";

export function LearnSection() {
  const {
    book,
    topics,
    selectedLearning,
    activeTopic,
    setActiveTopic,
    chat,
    ask,
    asking,
    askError,
  } = useBook();
  const [draft, setDraft] = useState("");

  if (!book || !selectedLearning.length) return null;
  const chosen = topics.filter((t) => selectedLearning.includes(t.id));
  const active = topics.find((t) => t.id === activeTopic) ?? chosen[0];
  if (!active) return null;
  const thread = chat.filter((c) => c.topicId === active.id);

  const send = () => {
    const q = draft.trim();
    if (!q || asking) return;
    setDraft("");
    void ask(q);
  };

  return (
    <SectionShell
      id="learn"
      eyebrow="Step 3"
      title="Ask anything about this topic"
      description="Answers are retrieved from the sections of your book that belong to the selected topic."
    >
      <div className="-mx-4 mb-5 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
        {chosen.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setActiveTopic(t.id)}
            className={`shrink-0 rounded-full border px-4 py-2 text-sm transition-colors ${
              t.id === active.id
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border bg-card hover:bg-accent"
            }`}
          >
            {t.title}
          </button>
        ))}
      </div>

      <Panel>
        <p className="text-xs uppercase tracking-wide text-muted-foreground">
          {active.chapterTitle !== active.title ? active.chapterTitle : "Active topic"}
        </p>
        <p className="text-lg font-semibold">{active.title}</p>

        <div className="mt-5 space-y-4">
          {thread.length === 0 ? (
            <div className="rounded-2xl bg-surface p-6 text-center text-sm text-muted-foreground">
              <MessageCircleQuestion className="mx-auto mb-2 h-5 w-5" />
              Ask your first doubt about this topic to get a book-grounded explanation.
            </div>
          ) : null}

          {thread.map((turn, i) =>
            turn.role === "user" ? (
              <div key={i} className="flex justify-end">
                <p className="max-w-[85%] rounded-2xl rounded-br-md bg-primary px-4 py-3 text-sm text-primary-foreground">
                  {turn.content}
                </p>
              </div>
            ) : (
              <div key={i} className="rounded-2xl bg-surface p-4 sm:p-5">
                <div className="prose-book text-sm">
                  <ReactMarkdown>{turn.content}</ReactMarkdown>
                </div>
                {turn.sources?.length ? (
                  <p className="mt-3 border-t border-border pt-3 text-xs text-muted-foreground">
                    From your book:{" "}
                    {turn.sources
                      .map(
                        (s) =>
                          `${s.kind} ${s.page}${s.chapterTitle ? ` · ${s.chapterTitle}` : ""}`,
                      )
                      .join("  ·  ")}
                  </p>
                ) : null}
              </div>
            ),
          )}

          {asking ? (
            <p className="flex items-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" /> Reading the relevant sections…
            </p>
          ) : null}
        </div>

        <Textarea
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) send();
          }}
          placeholder="Type your doubt, question, or something you didn't understand..."
          className="mt-5 min-h-32 rounded-2xl bg-background"
        />
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <Button className="rounded-full" onClick={send} disabled={asking || !draft.trim()}>
            <Send /> Explain this
          </Button>
          <span className="text-xs text-muted-foreground">⌘/Ctrl + Enter to send</span>
        </div>
        {askError ? (
          <p className="mt-3 text-sm text-destructive">
            {askError}{" "}
            <button className="underline" onClick={send}>
              Retry
            </button>
          </p>
        ) : null}
      </Panel>
    </SectionShell>
  );
}
