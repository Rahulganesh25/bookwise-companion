import { createFileRoute } from "@tanstack/react-router";
import { Check, Loader2 } from "lucide-react";
import { useState } from "react";
import { AppShell, PageHead } from "@/components/AppShell";
import { PaymentTestModeBanner } from "@/components/PaymentTestModeBanner";
import { useStripeCheckout } from "@/hooks/useStripeCheckout";
import { useAuth } from "@/lib/auth";
import { PLANS } from "@/lib/plans";
import { PLAN_PRICE_IDS, getStripeEnvironment } from "@/lib/stripe";
import { createPortalSession } from "@/lib/payments.functions";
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
  const { profile } = useAuth();
  const currentId = profile?.plan ?? "free";
  const { openCheckout, closeCheckout, isOpen, checkoutElement } = useStripeCheckout();
  const [error, setError] = useState<string | null>(null);
  const [portalLoading, setPortalLoading] = useState(false);

  const startCheckout = (planId: string) => {
    setError(null);
    const priceId = PLAN_PRICE_IDS[planId];
    if (!priceId) return;
    try {
      openCheckout({
        priceId,
        returnUrl: `${window.location.origin}/plan?checkout=complete`,
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Checkout is unavailable right now.");
    }
  };

  const openPortal = async () => {
    setError(null);
    setPortalLoading(true);
    try {
      const result = await createPortalSession({
        data: {
          returnUrl: `${window.location.origin}/plan`,
          environment: getStripeEnvironment(),
        },
      });
      if ("error" in result) throw new Error(result.error);
      window.open(result.url, "_blank");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not open billing settings.");
    } finally {
      setPortalLoading(false);
    }
  };

  return (
    <AppShell>
      <PaymentTestModeBanner />
      <PageHead
        eyebrow="Billing"
        title="Your plan"
        description="Upgrade when you want more books per month and longer tests."
      />

      <div className="mx-auto w-full max-w-6xl px-4 py-8">
        <div className="grid gap-4 md:grid-cols-3">
          {PLANS.map((p) => {
            const isCurrent = p.id === currentId;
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
                  disabled={isCurrent || p.id === "free"}
                  onClick={() => startCheckout(p.id)}
                  className={cn(
                    "mt-6 rounded-xl px-4 py-2.5 text-sm font-medium",
                    isCurrent || p.id === "free"
                      ? "cursor-default border border-border bg-secondary text-muted-foreground"
                      : "bg-primary text-primary-foreground hover:opacity-90",
                  )}
                >
                  {isCurrent ? "You're on this plan" : p.id === "free" ? "Included" : p.cta}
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

        {isOpen ? (
          <div className="mt-8">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-xl">Complete your upgrade</h2>
              <button
                onClick={closeCheckout}
                className="rounded-full border border-border px-3 py-1.5 text-sm text-muted-foreground hover:bg-secondary"
              >
                Cancel
              </button>
            </div>
            {checkoutElement}
          </div>
        ) : null}

        {currentId !== "free" ? (
          <div className="mt-8 rounded-2xl border border-border bg-secondary/50 p-4 text-sm text-muted-foreground">
            Need to update your card or cancel?{" "}
            <button
              onClick={openPortal}
              disabled={portalLoading}
              className="inline-flex items-center gap-1.5 font-medium text-foreground underline"
            >
              {portalLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
              Manage billing
            </button>
          </div>
        ) : null}
      </div>
    </AppShell>
  );
}
