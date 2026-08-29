import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Loader2, MessageSquareHeart, Star } from "lucide-react";
import { listMyFeedback, submitFeedback } from "@/lib/library.functions";

export function FeedbackCard({ className }: { className?: string }) {
  const send = useServerFn(submitFeedback);
  const fetchMine = useServerFn(listMyFeedback);
  const qc = useQueryClient();

  const [rating, setRating] = useState(5);
  const [message, setMessage] = useState("");
  const [done, setDone] = useState(false);

  const mine = useQuery({ queryKey: ["my-feedback"], queryFn: () => fetchMine() });

  const mutation = useMutation({
    mutationFn: () =>
      send({
        data: {
          rating,
          message: message.trim(),
          page: typeof window !== "undefined" ? window.location.pathname : "/dashboard",
        },
      }),
    onSuccess: () => {
      setMessage("");
      setDone(true);
      void qc.invalidateQueries({ queryKey: ["my-feedback"] });
    },
  });

  return (
    <div className={`rounded-3xl border border-border bg-card p-5 ${className ?? ""}`}>
      <div className="mb-3 flex items-center gap-2">
        <MessageSquareHeart className="h-4 w-4 text-muted-foreground" />
        <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          Share feedback
        </p>
      </div>

      {done ? (
        <div className="space-y-3">
          <p className="text-sm">Thank you — your feedback has been sent.</p>
          <button
            onClick={() => setDone(false)}
            className="rounded-full border border-border px-3 py-1.5 text-xs"
          >
            Send more feedback
          </button>
        </div>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!message.trim() || mutation.isPending) return;
            mutation.mutate();
          }}
          className="space-y-3"
        >
          <p className="text-sm text-muted-foreground">
            How is BookCognitio working for you? Tell us what to improve.
          </p>

          <div className="flex items-center gap-1.5" role="radiogroup" aria-label="Rating">
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                type="button"
                role="radio"
                aria-checked={rating === n}
                aria-label={`${n} out of 5`}
                onClick={() => setRating(n)}
                className="p-0.5"
              >
                <Star
                  className={`h-5 w-5 ${
                    n <= rating
                      ? "fill-highlight text-highlight"
                      : "text-muted-foreground/50"
                  }`}
                />
              </button>
            ))}
          </div>

          <textarea
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            rows={3}
            placeholder="What worked well, what felt off, what's missing…"
            className="w-full resize-y rounded-xl border border-border bg-background px-3 py-2.5 text-sm outline-none focus:border-foreground/40"
          />

          {mutation.isError ? (
            <p className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
              Couldn&apos;t send that. Please try again.
            </p>
          ) : null}

          <button
            type="submit"
            disabled={!message.trim() || mutation.isPending}
            className="flex items-center justify-center gap-2 rounded-full bg-primary px-4 py-2 text-sm font-medium text-primary-foreground disabled:opacity-50"
          >
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            Send feedback
          </button>
        </form>
      )}

      {mine.data?.feedback?.length ? (
        <div className="mt-4 border-t border-border pt-3">
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Your recent feedback
          </p>
          <ul className="space-y-1.5 text-sm text-muted-foreground">
            {mine.data.feedback.map((f) => (
              <li key={f.id} className="truncate">
                <span className="text-foreground">{f.rating}★</span> {f.message}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
