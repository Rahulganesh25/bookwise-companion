import { useEffect, useState } from "react";
import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable/index";
import { Brand } from "@/components/Brand";
import { useAuth } from "@/lib/auth";

type Mode = "signin" | "signup" | "forgot";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Sign in — BookCognitio" },
      {
        name: "description",
        content:
          "Sign in or create your BookCognitio account to upload books, study topic by topic and track what you understood.",
      },
      { property: "og:title", content: "Sign in — BookCognitio" },
      {
        property: "og:description",
        content: "Access your BookCognitio library, study sessions and progress.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AuthPage,
});

function safePath(raw: string | null) {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//")) return null;
  return raw;
}

function AuthPage() {
  const navigate = useNavigate();
  const { session, loading } = useAuth();
  const [mode, setMode] = useState<Mode>("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [pendingConfirm, setPendingConfirm] = useState(false);


  const next =
    typeof window !== "undefined"
      ? (safePath(new URLSearchParams(window.location.search).get("next")) ??
        safePath(sessionStorage.getItem("bc_next")))
      : null;

  useEffect(() => {
    if (!loading && session) {
      if (typeof window !== "undefined") sessionStorage.removeItem("bc_next");
      void navigate({ to: (next ?? "/dashboard") as "/dashboard" });
    }
  }, [loading, session, navigate, next]);

  // Surface a real reason when the provider redirect comes back with an error.
  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(
      window.location.hash.startsWith("#")
        ? window.location.hash.slice(1)
        : window.location.search,
    );
    const desc = params.get("error_description") ?? params.get("error");
    if (desc) setError(decodeURIComponent(desc.replace(/\+/g, " ")));
  }, []);


  const friendly = (raw: string) => {
    const m = raw.toLowerCase();
    if (m.includes("already registered") || m.includes("already been registered"))
      return "That email already has an account — sign in instead.";
    if (m.includes("invalid login")) return "Email or password looks wrong.";
    if (m.includes("password")) return "Password must be at least 6 characters.";
    if (m.includes("email not confirmed"))
      return "Confirm your email first — use the link we sent, or resend it below.";
    return raw;
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      if (mode === "forgot") {
        const { error } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: `${window.location.origin}/reset-password`,
        });
        if (error) throw error;
        setNotice("Check your inbox for the password reset link.");
      } else if (mode === "signup") {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo: `${window.location.origin}/auth?next=${encodeURIComponent(
              next ?? "/onboarding",
            )}`,
            data: { full_name: name },
          },
        });
        if (error) throw error;
        if (data.session) {
          void navigate({ to: (next ?? "/onboarding") as "/onboarding" });
        } else {
          setPendingConfirm(true);
          setNotice(
            `Almost there — we sent a confirmation link to ${email}. Open it on this device and you'll land straight back in BookCognitio.`,
          );
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        if (error) throw error;
      }
    } catch (err) {
      setError(friendly(err instanceof Error ? err.message : "Something went wrong."));
    } finally {
      setBusy(false);
    }
  };

  const resend = async () => {
    setBusy(true);
    setError(null);
    try {
      const { error } = await supabase.auth.resend({
        type: "signup",
        email,
        options: {
          emailRedirectTo: `${window.location.origin}/auth?next=${encodeURIComponent(
            next ?? "/onboarding",
          )}`,
        },
      });
      if (error) throw error;
      setNotice(`Confirmation link sent again to ${email}.`);
    } catch (err) {
      setError(friendly(err instanceof Error ? err.message : "Couldn't resend the email."));
    } finally {
      setBusy(false);
    }
  };


  const googleError = (raw: unknown) => {
    const msg =
      raw instanceof Error
        ? raw.message
        : typeof raw === "string"
          ? raw
          : raw && typeof raw === "object" && "message" in raw
            ? String((raw as { message: unknown }).message)
            : "";
    const low = msg.toLowerCase();
    if (low.includes("provider is not enabled") || low.includes("unsupported provider"))
      return "Google sign-in isn't enabled for this project yet. Enable the Google provider in Supabase Auth, then try again.";
    if (low.includes("redirect") || low.includes("requested path is invalid"))
      return "Google rejected the redirect URL for this site. Add this app's URL to the Supabase Auth redirect list.";
    if (low.includes("popup") || low.includes("closed"))
      return "The Google window was closed before sign-in finished.";
    return msg
      ? `Google sign-in failed: ${msg}`
      : "Google sign-in didn't complete. Please try again.";
  };

  const google = async () => {
    setError(null);
    setBusy(true);
    try {
      if (next) sessionStorage.setItem("bc_next", next);
      const result = await lovable.auth.signInWithOAuth("google", {
        redirect_uri: `${window.location.origin}/auth`,
      });
      if (result.error) {
        setError(googleError(result.error));
        setBusy(false);
        return;
      }
      if (result.redirected) return;
      setBusy(false);
    } catch (err) {
      setError(googleError(err));
      setBusy(false);
    }
  };


  return (
    <main className="flex min-h-screen flex-col bg-gradient-to-b from-highlight/12 via-background to-background">
      <div className="mx-auto w-full max-w-6xl px-4 py-5">
        <Brand />
      </div>
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-4 pb-16">
        <div className="rounded-3xl border border-border bg-card p-6 shadow-sm sm:p-8">
          <h1 className="text-3xl leading-tight">
            {mode === "signup"
              ? "Create your account"
              : mode === "forgot"
                ? "Reset your password"
                : "Welcome back"}
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            {mode === "signup"
              ? "Start reading with a study partner that actually checks your understanding."
              : mode === "forgot"
                ? "We'll email you a link to choose a new password."
                : "Sign in to pick up where you left off."}
          </p>

          {mode !== "forgot" ? (
            <>
              <button
                type="button"
                onClick={google}
                disabled={busy}
                className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl border border-border bg-background px-4 py-2.5 text-sm font-medium transition-colors hover:bg-secondary disabled:opacity-60"
              >
                <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden>
                  <path
                    fill="#4285F4"
                    d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5a5.6 5.6 0 0 1-2.4 3.7v3h3.9c2.3-2.1 3.5-5.2 3.5-8.9z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 24c3.2 0 5.9-1.1 7.9-2.9l-3.9-3c-1.1.7-2.4 1.2-4 1.2-3.1 0-5.7-2.1-6.6-4.9H1.4v3.1A12 12 0 0 0 12 24z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.4 14.4a7.2 7.2 0 0 1 0-4.6V6.7H1.4a12 12 0 0 0 0 10.8l4-3.1z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 4.8c1.8 0 3.4.6 4.6 1.8l3.4-3.4A12 12 0 0 0 1.4 6.7l4 3.1C6.3 6.9 8.9 4.8 12 4.8z"
                  />
                </svg>
                Continue with Google
              </button>
              <div className="my-5 flex items-center gap-3 text-xs text-muted-foreground">
                <span className="h-px flex-1 bg-border" />
                or use email
                <span className="h-px flex-1 bg-border" />
              </div>
            </>
          ) : null}

          <form onSubmit={submit} className="space-y-3">
            {mode === "signup" ? (
              <Field
                label="Your name"
                value={name}
                onChange={setName}
                type="text"
                placeholder="Rahul"
                required
              />
            ) : null}
            <Field
              label="Email"
              value={email}
              onChange={setEmail}
              type="email"
              placeholder="you@example.com"
              required
            />
            {mode !== "forgot" ? (
              <Field
                label="Password"
                value={password}
                onChange={setPassword}
                type="password"
                placeholder="••••••••"
                required
              />
            ) : null}

            {error ? (
              <p className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
                {error}
              </p>
            ) : null}
            {notice ? (
              <div className="rounded-lg bg-highlight/15 px-3 py-2 text-sm">
                <p>{notice}</p>
                {pendingConfirm ? (
                  <button
                    type="button"
                    onClick={resend}
                    disabled={busy}
                    className="mt-2 underline disabled:opacity-60"
                  >
                    Resend confirmation email
                  </button>
                ) : null}
              </div>
            ) : null}


            <button
              type="submit"
              disabled={busy}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-60"
            >
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              {mode === "signup"
                ? "Create account"
                : mode === "forgot"
                  ? "Send reset link"
                  : "Sign in"}
            </button>
          </form>

          <div className="mt-5 space-y-1.5 text-sm text-muted-foreground">
            {mode === "signin" ? (
              <>
                <p>
                  New here?{" "}
                  <button
                    className="font-medium text-foreground underline"
                    onClick={() => setMode("signup")}
                  >
                    Create an account
                  </button>
                </p>
                <p>
                  <button
                    className="underline"
                    onClick={() => setMode("forgot")}
                  >
                    Forgot your password?
                  </button>
                </p>
              </>
            ) : (
              <p>
                <button
                  className="font-medium text-foreground underline"
                  onClick={() => setMode("signin")}
                >
                  Back to sign in
                </button>
              </p>
            )}
          </div>
        </div>

        <p className="mt-6 text-center text-sm text-muted-foreground">
          <Link to="/" className="underline">
            Back to home
          </Link>
        </p>
      </div>
    </main>
  );
}

function Field({
  label,
  value,
  onChange,
  type,
  placeholder,
  required,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  type: string;
  placeholder?: string;
  required?: boolean;
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        {label}
      </span>
      <input
        className="w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm outline-none focus:border-foreground/40"
        value={value}
        type={type}
        placeholder={placeholder ?? ""}
        required={required ?? false}
        onChange={(e) => onChange(e.target.value)}
      />
    </label>
  );
}
