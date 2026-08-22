import { useMemo, useState } from "react";
import { ChevronDown, Check, ListTree, Search } from "lucide-react";
import { Panel, SectionShell } from "./Section";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useBook } from "@/lib/book-store";
import type { TopicNode } from "@/lib/types";

export function TopicPicker({
  selected,
  onToggle,
  compact,
}: {
  selected: string[];
  onToggle: (id: string) => void;
  compact?: boolean;
}) {
  const { topics } = useBook();
  const [open, setOpen] = useState<Record<string, boolean>>({});

  const grouped = useMemo(() => {
    const map = new Map<string, { title: string; items: TopicNode[] }>();
    for (const t of topics) {
      const entry = map.get(t.chapterId + t.chapterTitle) ?? {
        title: t.chapterTitle,
        items: [],
      };
      entry.items.push(t);
      map.set(t.chapterId + t.chapterTitle, entry);
    }
    return [...map.values()];
  }, [topics]);

  if (!topics.length) return null;

  return (
    <div className="space-y-3">
      {grouped.map((g, i) => {
        const single = g.items.length === 1 && g.items[0]!.isChapter;
        const isOpen = open[g.title] ?? (grouped.length <= 6 || compact === true);
        const allSelected = g.items.every((t) => selected.includes(t.id));

        if (single) {
          const t = g.items[0]!;
          const on = selected.includes(t.id);
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => onToggle(t.id)}
              className={`flex w-full items-center gap-3 rounded-2xl border p-4 text-left transition-colors ${
                on
                  ? "border-highlight bg-highlight/15"
                  : "border-border bg-card hover:bg-accent"
              }`}
            >
              <Box on={on} />
              <span className="min-w-0 flex-1">
                <span className="block text-xs uppercase tracking-wide text-muted-foreground">
                  {t.manual ? "Manual topic" : `Chapter ${i + 1}`}
                </span>
                <span className="block font-medium">{t.title}</span>
              </span>
            </button>
          );
        }

        return (
          <div key={g.title + i} className="overflow-hidden rounded-2xl border border-border bg-card">
            <div className="flex items-center gap-2 p-4">
              <button
                type="button"
                onClick={() =>
                  g.items.forEach((t) => {
                    if (allSelected === selected.includes(t.id)) onToggle(t.id);
                  })
                }
                className="flex min-w-0 flex-1 items-center gap-3 text-left"
              >
                <Box on={allSelected} />
                <span className="min-w-0">
                  <span className="block text-xs uppercase tracking-wide text-muted-foreground">
                    Chapter {i + 1}
                  </span>
                  <span className="block font-medium">{g.title}</span>
                </span>
              </button>
              <button
                type="button"
                aria-label="Toggle chapter"
                onClick={() => setOpen((o) => ({ ...o, [g.title]: !isOpen }))}
                className="rounded-full p-2 hover:bg-accent"
              >
                <ChevronDown
                  className={`h-4 w-4 transition-transform ${isOpen ? "rotate-180" : ""}`}
                />
              </button>
            </div>
            {isOpen ? (
              <div className="space-y-1 border-t border-border bg-surface/60 p-2">
                {g.items.map((t) => {
                  const on = selected.includes(t.id);
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => onToggle(t.id)}
                      className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm transition-colors ${
                        on ? "bg-highlight/20" : "hover:bg-accent"
                      }`}
                    >
                      <Box on={on} small />
                      <span>{t.title}</span>
                    </button>
                  );
                })}
              </div>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}

function Box({ on, small }: { on: boolean; small?: boolean }) {
  return (
    <span
      className={`flex shrink-0 items-center justify-center rounded-md border ${
        small ? "h-4 w-4" : "h-5 w-5"
      } ${on ? "border-primary bg-primary text-primary-foreground" : "border-border bg-background"}`}
    >
      {on ? <Check className="h-3 w-3" strokeWidth={3} /> : null}
    </span>
  );
}

export function TopicsSection() {
  const {
    book,
    topics,
    selectedLearning,
    toggleLearning,
    setActiveTopic,
    addManualTopics,
  } = useBook();
  const [manual, setManual] = useState("");
  const [notice, setNotice] = useState<string | null>(null);

  if (!book) return null;
  const noIndex = !book.hasIndex && !topics.some((t) => !t.manual);

  const submitManual = () => {
    const { added, missing } = addManualTopics(manual);
    if (missing.length && !added.length)
      setNotice(
        `We couldn't find ${missing.map((m) => `"${m}"`).join(", ")} in the uploaded book. Try another topic or check the spelling.`,
      );
    else if (missing.length)
      setNotice(
        `Added ${added.length} topic(s). Not found: ${missing.join(", ")}.`,
      );
    else setNotice(`Added ${added.length} topic(s) from your book.`);
    if (added.length) setManual("");
  };

  return (
    <SectionShell
      id="topics"
      eyebrow="Step 2"
      title="Choose what you want to learn"
      description={
        noIndex
          ? "No index detected in this book."
          : `Detected from the index of “${book.title}”. Pick one topic, several topics, or whole chapters.`
      }
    >
      {noIndex ? (
        <Panel className="mb-5">
          <div className="flex items-start gap-3">
            <ListTree className="mt-0.5 h-5 w-5 text-muted-foreground" />
            <div>
              <p className="font-semibold">No index detected</p>
              <p className="mt-1 text-sm text-muted-foreground">
                We couldn't find a structured index in this book. You can choose the
                topics you want to study manually.
              </p>
            </div>
          </div>
        </Panel>
      ) : null}

      <TopicPicker selected={selectedLearning} onToggle={toggleLearning} />

      <Panel className="mt-5">
        <p className="text-sm font-semibold">Enter the topics you want to study</p>
        <Textarea
          value={manual}
          onChange={(e) => setManual(e.target.value)}
          placeholder="Example: customer acquisition, product-market fit, pricing strategy"
          className="mt-3 min-h-24 rounded-2xl bg-background"
        />
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <Button
            variant="outline"
            className="rounded-full"
            onClick={submitManual}
            disabled={!manual.trim()}
          >
            <Search /> Find these topics in the book
          </Button>
          {notice ? (
            <p className="text-xs text-muted-foreground">{notice}</p>
          ) : null}
        </div>
      </Panel>

      <div className="mt-6 flex flex-wrap items-center gap-3">
        <Button
          size="lg"
          className="rounded-full"
          disabled={!selectedLearning.length}
          onClick={() => {
            setActiveTopic(selectedLearning[0] ?? null);
            document.getElementById("learn")?.scrollIntoView({ behavior: "smooth" });
          }}
        >
          Continue with selected topics
        </Button>
        <span className="text-sm text-muted-foreground">
          {selectedLearning.length} selected
        </span>
      </div>
    </SectionShell>
  );
}
