import { useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { BookOpen, Upload } from "lucide-react";
import { Panel } from "./Section";
import { Button } from "@/components/ui/button";
import { listBooks } from "@/lib/library.functions";

function when(iso?: string | null) {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleDateString(undefined, { day: "numeric", month: "short" });
}

export function SavedBooksCard({
  currentBookId,
  onUploadInstead,
  compact = false,
}: {
  currentBookId?: string | undefined;
  onUploadInstead?: () => void;
  compact?: boolean;
}) {
  const navigate = useNavigate();
  const fetchBooks = useServerFn(listBooks);
  const books = useQuery({ queryKey: ["books"], queryFn: () => fetchBooks() });

  const rows = (books.data?.books ?? []).filter((b) => b.id !== currentBookId);
  if (!rows.length && !onUploadInstead) return null;

  const open = (id: string) => navigate({ to: "/study", search: { book: id, new: undefined } });

  return (
    <Panel>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="flex items-center gap-2 text-sm font-semibold">
          <BookOpen className="h-4 w-4 text-muted-foreground" />
          {compact ? "Switch book" : "Your saved books"}
        </p>
        {onUploadInstead ? (
          <Button
            variant="outline"
            size="sm"
            className="rounded-full"
            onClick={onUploadInstead}
          >
            <Upload /> Upload another book
          </Button>
        ) : null}
      </div>

      {!compact ? (
        <p className="mt-1 text-xs text-muted-foreground">
          These are saved to your account — open one on any device, no re-upload needed.
        </p>
      ) : null}

      <div className="mt-3 grid gap-2 empty:mt-0">
        {rows.map((b) => (
          <button
            key={b.id}
            onClick={() => open(b.id)}
            className="flex w-full items-center justify-between gap-3 rounded-2xl bg-surface p-4 text-left transition-colors hover:bg-accent"
          >
            <span className="min-w-0">
              <span className="block truncate font-medium">{b.title}</span>
              <span className="mt-0.5 block text-xs text-muted-foreground">
                {(b.file_type ?? "book").toUpperCase()} · {b.topicCount} topics
                {when(b.last_studied_at) ? ` · last studied ${when(b.last_studied_at)}` : ""}
              </span>
            </span>
            <span className="shrink-0 text-xs font-medium text-primary">Open</span>
          </button>
        ))}
      </div>
    </Panel>
  );
}
