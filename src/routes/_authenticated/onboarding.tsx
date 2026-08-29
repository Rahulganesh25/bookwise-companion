import { useEffect, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Loader2 } from "lucide-react";
import { Brand } from "@/components/Brand";
import { saveOnboarding } from "@/lib/library.functions";
import { useAuth } from "@/lib/auth";

export const Route = createFileRoute("/_authenticated/onboarding")({
  head: () => ({
    meta: [
      { title: "Set up your profile — BookCognitio" },
      {
        name: "description",
        content:
          "Tell BookCognitio your name and what you do so explanations match your background.",
      },
      { property: "og:title", content: "Set up your profile — BookCognitio" },
      {
        property: "og:description",
        content: "A couple of details to personalise your study loop.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: OnboardingPage,
});

const PROFESSIONS = [
  "Student",
  "Software / engineering",
  "Sales or marketing",
  "Founder or manager",
  "Researcher or academic",
  "Healthcare",
  "Finance or law",
  "Something else",
];


function OnboardingPage() {
  const navigate = useNavigate();
  const { profile, refreshProfile } = useAuth();
  const save = useServerFn(saveOnboarding);

  const [displayName, setDisplayName] = useState("");
  const [profession, setProfession] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (profile?.display_name && !displayName) setDisplayName(profile.display_name);
  }, [profile?.display_name, displayName]);

  // Prefill the profession picked during the questionnaire so it isn't asked twice.
  useEffect(() => {
    if (profession) return;
    try {
      const raw = sessionStorage.getItem("bc_onboarding");
      const answers =
        raw ? ((JSON.parse(raw) as { answers?: Record<string, string> }).answers ?? {}) : {};
      const picked = answers['profession'] ?? profile?.profession ?? "";
      if (picked) setProfession(picked);
    } catch {
      /* ignore */
    }
  }, [profession, profile?.profession]);


  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    let answers: Record<string, string> = {};
    try {
      const raw = sessionStorage.getItem("bc_onboarding");
      if (raw) answers = (JSON.parse(raw) as { answers?: Record<string, string> }).answers ?? {};
    } catch {
      answers = {};
    }
    try {
      await save({ data: { displayName, profession, answers } });
      sessionStorage.removeItem("bc_onboarding");
      await refreshProfile();
      void navigate({ to: "/dashboard" });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't save your details.");
      setBusy(false);
    }
  };

  return (
    <main className="flex min-h-screen flex-col bg-gradient-to-b from-highlight/12 via-background to-background">
      <div className="mx-auto w-full max-w-6xl px-4 py-5">
        <Brand to="/dashboard" />
      </div>
      <div className="mx-auto flex w-full max-w-lg flex-1 flex-col justify-center px-4 pb-16">
        <div className="rounded-3xl border border-border bg-card p-6 sm:p-8">
          <h1 className="text-3xl leading-tight">Almost ready</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            We use this to write explanations at the right level for you.
          </p>

          <form onSubmit={submit} className="mt-6 space-y-5">
            <label className="block">
              <span className="mb-1 block text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                What should we call you?
              </span>
              <input
                required
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Rahul"
                className="w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm outline-none focus:border-foreground/40"
              />
            </label>

            <div>
              <span className="mb-2 block text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                What do you do?
              </span>
              <div className="grid gap-2 sm:grid-cols-2">
                {PROFESSIONS.map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setProfession(p)}
                    className={`rounded-xl border px-3 py-2.5 text-left text-sm transition-colors ${
                      profession === p
                        ? "border-foreground/40 bg-secondary"
                        : "border-border hover:bg-secondary/60"
                    }`}
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>

            {error ? (
              <p className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
                {error}
              </p>
            ) : null}

            <button
              disabled={busy || !displayName || !profession}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground disabled:opacity-50"
            >
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              Go to my dashboard
            </button>
          </form>
        </div>
      </div>
    </main>
  );
}
