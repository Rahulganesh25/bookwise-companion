import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Plus, Trash2 } from "lucide-react";
import { AppShell, PageHead } from "@/components/AppShell";
import { deleteBook, listBooks } from "@/lib/library.functions";

export const Route = createFileRoute("/_authenticated/library")({
  head: () => ({
    meta: [
      { title: "My books — BookCognitio" },
      {
        name: "description",
        content:
          "Every book you've uploaded, with topic counts, mastery scores and when you last studied them.",
      },
      { property: "og:title", content: "My books — BookCognitio" },
      {
        property: "og:description",
        content: "Your BookCognitio library and study history.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: LibraryPage,
});

function LibraryPage() {
  const qc = useQueryClient();
  const fetchBooks = useServerFn(listBooks);
  const removeBook = useServerFn(deleteBook);

  const books = useQuery({ queryKey: ["books"], queryFn: () => fetchBooks() });
  const del = useMutation({
    mutationFn: (bookId: string) => removeBook({ data: { bookId } }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["books"] }),
  });

  const rows = books.data?.books ?? [];

  return (
    <AppShell>
      <PageHead
        eyebrow="Library"
        title="My books"
        description="Everything you've uploaded, with how well you've understood it."
        actions={
          <Link
            to="/study"
            search={{ book: undefined, new: true }}
            className="flex items-center gap-2 rounded-full bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground no-underline"
          >
            <Plus className="h-4 w-4" /> Add a book
          </Link>
        }
      />

      <div className="mx-auto w-full max-w-6xl px-4 py-8">
        {books.isLoading ? (
          <p className="text-sm text-muted-foreground">Loading your books…</p>
        ) : rows.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-border p-10 text-center">
            <h2 className="text-2xl">No books yet</h2>
            <p className="mx-auto mt-2 max-w-sm text-sm text-muted-foreground">
              Upload a PDF, Word file, EPUB or a plain-text book and we'll turn it
              into study topics.
            </p>
            <Link
              to="/study"
              search={{ book: undefined, new: true }}
              className="mt-5 inline-block rounded-xl bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground no-underline"
            >
              Upload your first book
            </Link>
          </div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {rows.map((b) => (
              <div
                key={b.id}
                className="flex flex-col rounded-3xl border border-border bg-card p-5"
              >
                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  {(b.file_type ?? "book").toUpperCase()} · {b.page_count} pages
                </p>
                <h2 className="mt-1.5 text-xl leading-snug">{b.title}</h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  {b.topicCount} topics
                  {b.lastTopic ? ` · last studied: ${b.lastTopic}` : ""}
                </p>
                <div className="mt-4">
                  <div className="mb-1 flex items-center justify-between text-xs text-muted-foreground">
                    <span>Mastery</span>
                    <span className="font-semibold text-foreground">
                      {b.mastery == null ? "not tested" : `${b.mastery}%`}
                    </span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-secondary">
                    <div
                      className="h-full rounded-full bg-highlight"
                      style={{ width: `${b.mastery ?? 0}%` }}
                    />
                  </div>
                </div>
                <div className="mt-5 flex items-center gap-2">
                  <Link
                    to="/study"
                    search={{ book: b.id, new: undefined }}
                    className="flex-1 rounded-xl bg-primary px-3 py-2 text-center text-sm font-medium text-primary-foreground no-underline"
                  >
                    Study
                  </Link>

                  <button
                    onClick={() => {
                      if (confirm(`Remove "${b.title}" and all its progress?`))
                        del.mutate(b.id);
                    }}
                    className="rounded-xl border border-border p-2 text-muted-foreground hover:text-destructive"
                    aria-label="Delete book"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}
