import { useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { Brand } from "@/components/Brand";

export const Route = createFileRoute("/reset-password")({
  head: () => ({
    meta: [
      { title: "Choose a new password — BookCognitio" },
      {
        name: "description",
        content: "Set a new password for your BookCognitio account.",
      },
      { property: "og:title", content: "Choose a new password — BookCognitio" },
      {
        property: "og:description",
        content: "Set a new password for your BookCognitio account.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ResetPassword,
});

function ResetPassword() {
  const navigate = useNavigate();
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const { error } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (error) {
      setError(error.message);
      return;
    }
    setDone(true);
    setTimeout(() => void navigate({ to: "/dashboard" }), 1200);
  };

  return (
    <main className="flex min-h-screen flex-col bg-gradient-to-b from-highlight/12 via-background to-background">
      <div className="mx-auto w-full max-w-6xl px-4 py-5">
        <Brand />
      </div>
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-4 pb-16">
        <div className="rounded-3xl border border-border bg-card p-6 shadow-sm sm:p-8">
          <h1 className="text-3xl leading-tight">Choose a new password</h1>
          {done ? (
            <p className="mt-4 rounded-lg bg-highlight/15 px-3 py-2 text-sm">
              Password updated. Taking you to your dashboard…
            </p>
          ) : (
            <form onSubmit={submit} className="mt-5 space-y-3">
              <label className="block">
                <span className="mb-1 block text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  New password
                </span>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm outline-none focus:border-foreground/40"
                />
              </label>
              {error ? (
                <p className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
                  {error}
                </p>
              ) : null}
              <button
                disabled={busy}
                className="w-full rounded-xl bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground disabled:opacity-60"
              >
                Update password
              </button>
            </form>
          )}
        </div>
      </div>
    </main>
  );
}
