import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { BookOpen, Plus, Sparkles, TrendingDown } from "lucide-react";
import { AppShell, PageHead } from "@/components/AppShell";
import { FeedbackCard } from "@/components/FeedbackCard";

import { getDashboard, listBooks } from "@/lib/library.functions";
import { useAuth } from "@/lib/auth";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({
    meta: [
      { title: "Dashboard — BookCognitio" },
      {
        name: "description",
        content:
          "Your reading dashboard: recent activity, mastery across topics and the areas worth revisiting.",
      },
      { property: "og:title", content: "Dashboard — BookCognitio" },
      {
        property: "og:description",
        content: "See what you've studied and what still needs work.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: DashboardPage,
});

function DashboardPage() {
  const { profile } = useAuth();
  const fetchDashboard = useServerFn(getDashboard);
  const fetchBooks = useServerFn(listBooks);

  const dash = useQuery({ queryKey: ["dashboard"], queryFn: () => fetchDashboard() });
  const books = useQuery({ queryKey: ["books"], queryFn: () => fetchBooks() });

  const recentBooks = (books.data?.books ?? []).slice(0, 3);
  const lastBook = [...(books.data?.books ?? [])].sort((a, b) =>
    String(b.last_studied_at ?? b.created_at).localeCompare(
      String(a.last_studied_at ?? a.created_at),
    ),
  )[0];
  const name = profile?.display_name?.split(" ")[0] ?? "there";

  return (
    <AppShell>
      <PageHead
        eyebrow="Dashboard"
        title={`Welcome back, ${name}.`}
        description="Pick up a book, or start with the topics your last test flagged."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {lastBook ? (
              <Link
                to="/study"
                search={{ book: lastBook.id, new: undefined }}
                className="flex items-center gap-2 rounded-full bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground no-underline"
              >
                <BookOpen className="h-4 w-4" /> Continue “{lastBook.title}”
              </Link>
            ) : null}
            <Link
              to="/study"
              search={{ book: undefined, new: true }}
              className={`flex items-center gap-2 rounded-full px-4 py-2.5 text-sm font-medium no-underline ${
                lastBook
                  ? "border border-border text-foreground"
                  : "bg-primary text-primary-foreground"
              }`}
            >
              <Plus className="h-4 w-4" /> New book
            </Link>
          </div>
        }
      />

      <div className="mx-auto grid w-full max-w-6xl gap-4 px-4 py-8 lg:grid-cols-3">
        <Card className="lg:col-span-1">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Overall mastery
          </p>
          <p className="mt-2 text-5xl">
            {dash.data?.overallMastery == null ? "—" : `${dash.data.overallMastery}%`}
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            {dash.data?.topicCount
              ? `across ${dash.data.topicCount} topics`
              : "Take a test to see your score"}
          </p>
        </Card>

        <Card className="lg:col-span-2">
          <div className="mb-3 flex items-center gap-2">
            <TrendingDown className="h-4 w-4 text-muted-foreground" />
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Worth revisiting
            </p>
          </div>
          {dash.data?.weakTopics?.length ? (
            <ul className="space-y-2">
              {dash.data.weakTopics.map((t) => (
                <li
                  key={t.id}
                  className="flex items-center justify-between gap-3 rounded-xl bg-secondary/60 px-3 py-2 text-sm"
                >
                  <span>
                    <span className="font-medium">{t.title}</span>
                    {t.bookTitle ? (
                      <span className="text-muted-foreground"> · {t.bookTitle}</span>
                    ) : null}
                  </span>
                  <span className="shrink-0 font-semibold">
                    {Math.round(Number(t.mastery))}%
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">
              Nothing flagged yet — take a test and weak topics will show up here.
            </p>
          )}
        </Card>

        <Card className="lg:col-span-2">
          <div className="mb-3 flex items-center gap-2">
            <BookOpen className="h-4 w-4 text-muted-foreground" />
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Recent books
            </p>
          </div>
          {recentBooks.length ? (
            <ul className="space-y-2">
              {recentBooks.map((b) => (
                <li
                  key={b.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-border px-3 py-2.5 text-sm"
                >
                  <span className="min-w-0">
                    <span className="block truncate font-medium">{b.title}</span>
                    <span className="text-xs text-muted-foreground">
                      {b.topicCount} topics
                      {b.mastery != null ? ` · ${b.mastery}% mastery` : ""}
                    </span>
                  </span>
                  <Link
                    to="/library"
                    className="shrink-0 rounded-full border border-border px-3 py-1 text-xs no-underline"
                  >
                    Open
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">
              No books yet. Upload one to get started.
            </p>
          )}
        </Card>

        <Card>
          <div className="mb-3 flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-muted-foreground" />
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Activity
            </p>
          </div>
          {dash.data?.events?.length ? (
            <ul className="space-y-2 text-sm">
              {dash.data.events.map((e, i) => (
                <li key={i} className="text-muted-foreground">
                  <span className="text-foreground">{e.label}</span>
                  {e.bookTitle ? ` · ${e.bookTitle}` : ""}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">Your activity will appear here.</p>
          )}
        </Card>

        <FeedbackCard className="lg:col-span-3" />
      </div>
    </AppShell>
  );
}


function Card({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={`rounded-3xl border border-border bg-card p-5 ${className ?? ""}`}>
      {children}
    </div>
  );
}
