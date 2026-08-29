export type PlanId = "free" | "reader" | "deep_reader";

export type Plan = {
  id: PlanId;
  name: string;
  price: string;
  /** Amount in paise (INR smallest unit) charged per month. 0 for free. */
  amountPaise: number;
  cadence: string;
  tagline: string;
  booksPerMonth: number;
  features: string[];
  cta: string;
  featured?: boolean;
};

export const PLANS: Plan[] = [
  {
    id: "free",
    name: "Free",
    price: "₹0",
    amountPaise: 0,
    cadence: "forever",
    tagline: "Try the full loop on a couple of books.",
    booksPerMonth: 2,
    features: [
      "2 books per month",
      "Automatic chapter & topic detection",
      "Topic-grounded AI explanations",
      "Up to 10 questions per test",
      "Basic score breakdown",
    ],
    cta: "Start free",
  },
  {
    id: "reader",
    name: "Reader",
    price: "₹299",
    amountPaise: 29900,
    cadence: "per month",
    tagline: "For people who finish what they start.",
    booksPerMonth: 10,
    features: [
      "10 books per month",
      "Unlimited doubt-solving chat",
      "Up to 25 questions per test",
      "Topic-wise mastery tracking",
      "Saved history across devices",
    ],
    cta: "Choose Reader",
    featured: true,
  },
  {
    id: "deep_reader",
    name: "Deep Reader",
    price: "₹599",
    amountPaise: 59900,
    cadence: "per month",
    tagline: "Serious study, measured properly.",
    booksPerMonth: 30,
    features: [
      "30 books per month",
      "Everything in Reader",
      "Up to 50 questions per test",
      "Scenario & analytical question types",
      "Progress dashboard and revision plans",
      "Priority AI processing",
    ],
    cta: "Choose Deep Reader",
  },
];

export function planById(id: PlanId) {
  return PLANS.find((p) => p.id === id) ?? PLANS[0]!;
}
