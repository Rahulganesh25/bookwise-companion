import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { AppShell, PageHead } from "@/components/AppShell";
import { getProgress } from "@/lib/library.functions";

export const Route = createFileRoute("/_authenticated/progress")({
  head: () => ({
    meta: [
      { title: "Progress — BookCognitio" },
      {
        name: "description",
        content:
          "Track mastery per topic, test history and how your understanding improves over time.",
      },
      { property: "og:title", content: "Progress — BookCognitio" },
      {
        property: "og:description",
        content: "Your mastery scores and test history in one place.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ProgressPage,
});

function ProgressPage() {
  const fetchProgress = useServerFn(getProgress);
  const { data, isLoading } = useQuery({
    queryKey: ["progress"],
    queryFn: () => fetchProgress(),
  });

  const books = data?.books ?? [];
  const topics = data?.topics ?? [];
  const assessments = data?.assessments ?? [];
  const bookTitles = new Map(books.map((b) => [b.id, b.title]));

  return (
    <AppShell>
      <PageHead
        eyebrow="Progress"
        title="What you actually understood"
        description="Mastery is the running average of your test scores per topic."
      />

      <div className="mx-auto w-full max-w-6xl space-y-8 px-4 py-8">
        {isLoading ? (
          <p className="text-sm text-muted-foreground">Loading your progress…</p>
        ) : null}

        {!isLoading && !topics.length ? (
          <div className="rounded-3xl border border-dashed border-border p-10 text-center">
            <h2 className="text-2xl">Nothing measured yet</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Upload a book, study a few topics and take a test — your scores land
              here.
            </p>
          </div>
        ) : null}

        {books.map((b) => {
          const ts = topics.filter((t) => t.book_id === b.id);
          if (!ts.length) return null;
          return (
            <section key={b.id} className="rounded-3xl border border-border bg-card p-5">
              <h2 className="text-xl">{b.title}</h2>
              <ul className="mt-4 space-y-3">
                {ts.map((t) => {
                  const pct = t.mastery == null ? null : Math.round(Number(t.mastery));
                  return (
                    <li key={t.id}>
                      <div className="mb-1 flex items-baseline justify-between gap-3 text-sm">
                        <span className="min-w-0 truncate">
                          {t.title}
                          {t.chapter_title && t.chapter_title !== t.title ? (
                            <span className="text-muted-foreground">
                              {" "}
                              · {t.chapter_title}
                            </span>
                          ) : null}
                        </span>
                        <span className="shrink-0 font-semibold">
                          {pct == null ? "—" : `${pct}%`}
                        </span>
                      </div>
                      <div className="h-1.5 overflow-hidden rounded-full bg-secondary">
                        <div
                          className="h-full rounded-full bg-highlight"
                          style={{ width: `${pct ?? 0}%` }}
                        />
                      </div>
                    </li>
                  );
                })}
              </ul>
            </section>
          );
        })}

        {assessments.length ? (
          <section className="rounded-3xl border border-border bg-card p-5">
            <h2 className="text-xl">Test history</h2>
            <ul className="mt-4 divide-y divide-border text-sm">
              {assessments.map((a) => (
                <li key={a.id} className="flex items-center justify-between gap-3 py-2.5">
                  <span className="min-w-0">
                    <span className="block truncate">
                      {bookTitles.get(a.book_id) ?? "Book"}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {a.question_count} questions · {a.difficulty} ·{" "}
                      {new Date(a.created_at).toLocaleDateString()}
                    </span>
                  </span>
                  <span className="shrink-0 text-lg font-semibold">{a.overall}%</span>
                </li>
              ))}
            </ul>
          </section>
        ) : null}
      </div>
    </AppShell>
  );
}
