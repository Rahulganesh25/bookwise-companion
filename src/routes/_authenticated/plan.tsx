import { createFileRoute } from "@tanstack/react-router";
import { Check, Loader2 } from "lucide-react";
import { useCallback } from "react";
import { AppShell, PageHead } from "@/components/AppShell";
import { useRazorpayCheckout } from "@/hooks/useRazorpayCheckout";
import { useAuth } from "@/lib/auth";
import { PLANS, type PlanId } from "@/lib/plans";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/plan")({
  head: () => ({
    meta: [
      { title: "Your plan — BookCognitio" },
      {
        name: "description",
        content:
          "Review your BookCognitio plan, monthly book allowance and upgrade options.",
      },
      { property: "og:title", content: "Your plan — BookCognitio" },
      {
        property: "og:description",
        content: "Manage your BookCognitio subscription.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: PlanPage,
});

function PlanPage() {
  const { profile, user, refreshProfile } = useAuth();
  const currentId = profile?.plan ?? "free";

  const onSuccess = useCallback(() => {
    void refreshProfile();
  }, [refreshProfile]);

  const { startCheckout, loadingPlan, error } = useRazorpayCheckout({
    onSuccess,
    prefill: {
      name: profile?.display_name ?? undefined,
      email: user?.email ?? undefined,
    },
  });

  return (
    <AppShell>
      <div className="w-full border-b border-highlight/50 bg-highlight/25 px-4 py-2 text-center text-sm text-foreground">
        Payments run in Razorpay test mode. Use card 4111 1111 1111 1111, any future
        expiry, CVV 123 and OTP 1234.
      </div>
      <PageHead
        eyebrow="Billing"
        title="Your plan"
        description="Upgrade when you want more books per month and longer tests. Plans are billed monthly in INR."
      />

      <div className="mx-auto w-full max-w-6xl px-4 py-8">
        <div className="grid gap-4 md:grid-cols-3">
          {PLANS.map((p) => {
            const isCurrent = p.id === currentId;
            const isFree = p.id === "free";
            const busy = loadingPlan === p.id;
            return (
              <div
                key={p.id}
                className={cn(
                  "flex flex-col rounded-3xl border bg-card p-6",
                  isCurrent ? "border-foreground/40 ring-1 ring-highlight/40" : "border-border",
                )}
              >
                {isCurrent ? (
                  <span className="mb-3 w-fit rounded-full bg-highlight/25 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide">
                    Current plan
                  </span>
                ) : null}
                <h2 className="text-2xl">{p.name}</h2>
                <p className="mt-1 text-sm text-muted-foreground">{p.tagline}</p>
                <p className="mt-5 flex items-baseline gap-1.5">
                  <span className="text-4xl">{p.price}</span>
                  <span className="text-sm text-muted-foreground">{p.cadence}</span>
                </p>
                <ul className="mt-5 flex-1 space-y-2.5 text-sm">
                  {p.features.map((f) => (
                    <li key={f} className="flex gap-2">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-highlight-foreground" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
                <button
                  disabled={isFree || busy}
                  onClick={() => void startCheckout(p.id as PlanId)}
                  className={cn(
                    "mt-6 inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium",
                    isFree
                      ? "cursor-default border border-border bg-secondary text-muted-foreground"
                      : "bg-primary text-primary-foreground hover:opacity-90 disabled:opacity-60",
                  )}
                >
                  {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                  {isFree
                    ? "Included"
                    : isCurrent
                      ? "Renew for another month"
                      : p.cta}
                </button>
              </div>
            );
          })}
        </div>

        {error ? (
          <p className="mt-6 rounded-2xl border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive">
            {error}
          </p>
        ) : null}

        {currentId !== "free" && profile?.plan_expires_at ? (
          <div className="mt-8 rounded-2xl border border-border bg-secondary/50 p-4 text-sm text-muted-foreground">
            Your {currentId === "reader" ? "Reader" : "Deep Reader"} access runs until{" "}
            <span className="font-medium text-foreground">
              {new Date(profile.plan_expires_at).toLocaleDateString()}
            </span>
            . Pay again any time to add another month — there is no auto-renewal, so you
            are never charged without acting.
          </div>
        ) : null}
      </div>
    </AppShell>
  );
}
