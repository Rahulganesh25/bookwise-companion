import { createFileRoute, Link } from "@tanstack/react-router";
import { Check } from "lucide-react";
import { MarketingShell } from "@/components/MarketingShell";
import { PLANS } from "@/lib/plans";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/pricing")({
  head: () => ({
    meta: [
      { title: "Pricing — BookCognitio" },
      {
        name: "description",
        content:
          "Simple plans for readers: start free with 2 books a month, or go further with Reader at $4.99 and Deep Reader at $9.99.",
      },
      { property: "og:title", content: "Pricing — BookCognitio" },
      {
        property: "og:description",
        content:
          "Free, Reader and Deep Reader plans for AI-guided book study and evaluation.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: PricingPage,
});

function PricingPage() {
  return (
    <MarketingShell>
      <main>
        <section className="bg-gradient-to-b from-highlight/12 via-background to-background">
          <div className="mx-auto w-full max-w-3xl px-4 pb-8 pt-14 text-center sm:pt-20">
            <p className="mb-3 text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">
              Pricing
            </p>
            <h1 className="text-4xl leading-[1.1] sm:text-5xl">
              Pay for <span className="mark-highlight">understanding</span>, not
              for pages.
            </h1>
            <p className="mx-auto mt-4 max-w-xl text-base text-muted-foreground">
              Every plan includes topic detection, book-grounded answers and AI
              evaluation. Bigger plans simply let you read more.
            </p>
          </div>
        </section>

        <section className="mx-auto w-full max-w-6xl px-4 pb-16">
          <div className="grid gap-4 md:grid-cols-3">
            {PLANS.map((p) => (
              <div
                key={p.id}
                className={cn(
                  "flex flex-col rounded-3xl border bg-card p-6",
                  p.featured
                    ? "border-foreground/25 shadow-md ring-1 ring-highlight/40"
                    : "border-border",
                )}
              >
                {p.featured ? (
                  <span className="mb-3 w-fit rounded-full bg-highlight/25 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide">
                    Most popular
                  </span>
                ) : null}
                <h2 className="text-2xl">{p.name}</h2>
                <p className="mt-1 text-sm text-muted-foreground">{p.tagline}</p>
                <p className="mt-5 flex items-baseline gap-1.5">
                  <span className="text-4xl">{p.price}</span>
                  <span className="text-sm text-muted-foreground">
                    {p.cadence}
                  </span>
                </p>
                <ul className="mt-5 flex-1 space-y-2.5 text-sm">
                  {p.features.map((f) => (
                    <li key={f} className="flex gap-2">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-highlight-foreground" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
                <Link
                  to="/start"
                  search={{ plan: p.id }}
                  className={cn(
                    "mt-6 rounded-xl px-4 py-2.5 text-center text-sm font-medium no-underline",
                    p.featured
                      ? "bg-primary text-primary-foreground"
                      : "border border-border bg-background hover:bg-secondary",
                  )}
                >
                  {p.cta}
                </Link>
              </div>
            ))}
          </div>

          <p className="mt-8 text-center text-sm text-muted-foreground">
            Plans renew monthly and can be changed or cancelled at any time.
          </p>
        </section>
      </main>
    </MarketingShell>
  );
}
