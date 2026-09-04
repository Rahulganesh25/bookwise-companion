import type { ReactNode } from "react";
import { createFileRoute } from "@tanstack/react-router";
import {
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  FileText,
  Filter,
  Layers,
  Lightbulb,
  MessageCircleQuestion,
  Quote,
  Search,
  Send,
  Sparkles,
  Target,
  TrendingUp,
  Upload,
} from "lucide-react";
import logo from "@/assets/logo.png";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/showcase")({
  head: () => ({
    meta: [
      { title: "Showcase — BookCognitio" },
      { name: "robots", content: "noindex,nofollow" },
      { name: "description", content: "Internal product showcase frames." },
    ],
  }),
  component: Showcase,
});

/* ---------- shared chrome ---------- */

function Frame({
  id,
  nav,
  children,
}: {
  id: string;
  nav: string;
  children: ReactNode;
}) {
  return (
    <div
      id={id}
      className="relative flex h-[760px] w-[1270px] shrink-0 flex-col overflow-hidden bg-background"
    >
      <header className="border-b border-border/70 bg-background/85">
        <div className="mx-auto flex w-full max-w-[1180px] items-center gap-4 px-8 py-3">
          <div className="flex items-center gap-2.5">
            <img src={logo} alt="" className="h-8 w-8 rounded-lg object-contain" />
            <span className="text-xl leading-none tracking-tight text-foreground">
              Book<span className="italic">Cognitio</span>
            </span>
          </div>
          <nav className="ml-4 flex items-center gap-1">
            {["Dashboard", "My books", "Study", "Progress", "Plan"].map((n) => (
              <span
                key={n}
                className={cn(
                  "rounded-full px-3 py-1.5 text-sm",
                  n === nav
                    ? "bg-secondary font-medium text-foreground"
                    : "text-muted-foreground",
                )}
              >
                {n}
              </span>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-3">
            <span className="rounded-full border border-border px-3 py-1 text-xs font-semibold text-muted-foreground">
              Reader plan
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground">
              RG
            </span>
          </div>
        </div>
      </header>
      <div className="mx-auto w-full max-w-[1180px] flex-1 px-8 py-6">{children}</div>
    </div>
  );
}

function Head({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow: string;
  title: string;
  description: string;
  actions?: ReactNode;
}) {
  return (
    <div className="mb-4 flex items-end justify-between gap-6">
      <div>
        <p className="mb-1.5 text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">
          {eyebrow}
        </p>
        <h1 className="text-[28px] leading-tight">{title}</h1>
        <p className="mt-1 max-w-3xl text-sm text-muted-foreground">{description}</p>
      </div>
      {actions}
    </div>
  );
}

function Card({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <div
      className={cn(
        "rounded-3xl border border-border bg-card p-6 shadow-[0_1px_2px_rgba(60,40,20,0.04)]",
        className,
      )}
    >
      {children}
    </div>
  );
}

function Bar({ percent }: { percent: number }) {
  return (
    <div className="h-2 w-full overflow-hidden rounded-full bg-surface">
      <div
        className="h-full rounded-full bg-highlight"
        style={{ width: `${percent}%` }}
      />
    </div>
  );
}

function Cover({
  title,
  author,
  className,
}: {
  title: string;
  author: string;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col justify-between rounded-xl bg-primary p-3 text-primary-foreground shadow-[0_6px_16px_rgba(60,40,20,0.18)]",
        className,
      )}
    >
      <span className="text-[9px] uppercase tracking-[0.2em] opacity-70">Non-fiction</span>
      <span className="font-display text-[13px] leading-[1.08]">{title}</span>
      <span className="truncate text-[8px] opacity-70">{author}</span>
    </div>
  );
}

const PRIMARY_BTN =
  "inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground";
const GHOST_BTN =
  "inline-flex items-center gap-2 rounded-full border border-border bg-card px-4 py-2.5 text-sm font-medium text-foreground";

/* ---------- screens ---------- */

function Screen1() {
  const books = [
    {
      t: "Zero to One",
      a: "Peter Thiel",
      meta: "PDF · 224 pages · 14 topics",
      status: "Studying",
      progress: 62,
      note: "Last studied: Monopoly",
      active: true,
    },
    {
      t: "Thinking, Fast and Slow",
      a: "Daniel Kahneman",
      meta: "EPUB · 499 pages · 21 topics",
      status: "Ready",
      progress: 18,
      note: "Last studied: Anchoring",
      active: false,
    },
    {
      t: "The Lean Startup",
      a: "Eric Ries",
      meta: "PDF · 336 pages · 12 topics",
      status: "Completed",
      progress: 100,
      note: "Mastery 88%",
      active: false,
    },
  ];
  return (
    <Frame id="s1" nav="My books">
      <Head
        eyebrow="Library"
        title="Upload a non-fiction book. Start understanding it."
        description="BookCognitio reads the structure of business and non-fiction books and turns them into an interactive learning experience."
        actions={
          <span className={PRIMARY_BTN}>
            <Upload className="h-4 w-4" /> Upload a book
          </span>
        }
      />
      <div className="grid grid-cols-[1fr_360px] gap-5">
        <div className="grid gap-4">
          {books.map((b) => (
            <Card
              key={b.t}
              className={cn(
                "flex items-center gap-5 p-5",
                b.active && "ring-1 ring-highlight/60",
              )}
            >
              <Cover title={b.t} author={b.a} className="h-[104px] w-[74px] shrink-0" />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <h3 className="text-[22px] leading-none">{b.t}</h3>
                  <span
                    className={cn(
                      "rounded-full px-2.5 py-0.5 text-[11px] font-semibold",
                      b.status === "Studying"
                        ? "bg-highlight/30 text-highlight-foreground"
                        : "bg-secondary text-muted-foreground",
                    )}
                  >
                    {b.status}
                  </span>
                </div>
                <p className="mt-1 text-xs text-muted-foreground">{b.meta}</p>
                <div className="mt-3.5 flex items-center gap-3 whitespace-nowrap">
                  <div className="w-[260px]">
                    <Bar percent={b.progress} />
                  </div>
                  <span className="text-xs tabular-nums text-muted-foreground">
                    {b.progress}% · {b.note}
                  </span>
                </div>
              </div>
              <span className={b.active ? PRIMARY_BTN : GHOST_BTN}>
                {b.active ? "Continue learning" : "Start learning"}
                <ArrowRight className="h-4 w-4" />
              </span>
            </Card>
          ))}
        </div>

        <Card className="p-5">
          <p className="text-sm font-semibold">Add a new book</p>
          <div className="mt-3 rounded-2xl border-2 border-dashed border-border bg-surface/60 p-5 text-center">
            <FileText className="mx-auto h-6 w-6 text-muted-foreground" />
            <p className="mt-2 text-sm font-medium">zero-to-one.pdf</p>
            <p className="text-xs text-muted-foreground">4.2 MB · uploaded</p>
            <div className="mt-3">
              <Bar percent={100} />
            </div>
            <p className="mt-2 flex items-center justify-center gap-1.5 text-xs font-medium text-foreground">
              <CheckCircle2 className="h-3.5 w-3.5 text-highlight" /> Index detected · 14
              topics found
            </p>
          </div>
          <p className="mt-4 text-xs uppercase tracking-wide text-muted-foreground">
            Supported
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            PDF, Word, EPUB, Markdown and plain-text non-fiction books.
          </p>
          <div className="mt-4 rounded-2xl bg-surface p-4">
            <p className="text-xs text-muted-foreground">Books this month</p>
            <p className="font-display text-3xl">3 / 10</p>
            <p className="mt-1 text-xs text-muted-foreground">Reader plan</p>
          </div>
          <span className={cn(PRIMARY_BTN, "mt-4 w-full justify-center")}>
            <Sparkles className="h-4 w-4" /> Start learning
          </span>
        </Card>
      </div>
    </Frame>
  );
}

const TOPICS = [
  {
    n: "01",
    t: "The Challenge of the Future",
    s: "Vertical vs. horizontal progress",
    sec: 9,
    tag: "Foundations",
  },
  { n: "03", t: "All Happy Companies Are Different", s: "Monopoly", sec: 12, tag: "Core idea" },
  { n: "04", t: "The Ideology of Competition", s: "Competition", sec: 10, tag: "Core idea" },
  { n: "05", t: "Last Mover Advantage", s: "Durable cash flows", sec: 11, tag: "Strategy" },
  { n: "06", t: "You Are Not a Lottery Ticket", s: "Definite optimism", sec: 8, tag: "Mindset" },
  { n: "08", t: "Secrets", s: "Finding what others miss", sec: 9, tag: "Core idea" },
  { n: "11", t: "If You Build It, Will They Come?", s: "Distribution", sec: 10, tag: "Strategy" },
  { n: "13", t: "Seeing Green", s: "The seven questions", sec: 7, tag: "Case study" },
];

function Screen2() {
  return (
    <Frame id="s2" nav="Study">
      <Head
        eyebrow="Step 1 · Zero to One"
        title="We read the book's index and built your topics"
        description="14 chapters analysed · 96 sections mapped. Select the topics you want to understand — everything after this stays grounded in those pages."
        actions={
          <span className={PRIMARY_BTN}>
            Study 3 selected topics <ArrowRight className="h-4 w-4" />
          </span>
        }
      />
      <div className="grid grid-cols-[300px_1fr] gap-5">
        <Card className="p-5">
          <div className="flex items-center gap-3">
            <Cover title="Zero to One" author="Peter Thiel" className="h-[92px] w-[66px]" />
            <div>
              <p className="text-[17px] leading-tight">Zero to One</p>
              <p className="text-xs text-muted-foreground">Peter Thiel · 224 pages</p>
            </div>
          </div>
          <div className="mt-5 space-y-3 text-sm">
            {[
              ["Index detected", "Table of contents"],
              ["Chapters", "14"],
              ["Topics extracted", "14"],
              ["Passages indexed", "612"],
            ].map(([k, v]) => (
              <div key={k} className="flex justify-between">
                <span className="text-muted-foreground">{k}</span>
                <span className="font-medium">{v}</span>
              </div>
            ))}
          </div>
          <div className="mt-5 rounded-2xl bg-surface p-4">
            <p className="flex items-center gap-2 text-xs font-semibold">
              <Layers className="h-3.5 w-3.5" /> Selected
            </p>
            <p className="mt-2 text-sm text-muted-foreground">
              Monopoly · Competition · Distribution
            </p>
          </div>
        </Card>

        <div>
          <div className="mb-3 flex items-center gap-2">
            <span className="flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1.5 text-xs text-muted-foreground">
              <Search className="h-3.5 w-3.5" /> Search topics
            </span>
            {["All 14", "Core ideas", "Strategy", "Mindset"].map((f, i) => (
              <span
                key={f}
                className={cn(
                  "rounded-full px-3 py-1.5 text-xs",
                  i === 0
                    ? "bg-primary text-primary-foreground"
                    : "border border-border bg-card text-muted-foreground",
                )}
              >
                {f}
              </span>
            ))}
            <span className="ml-auto flex items-center gap-1.5 text-xs text-muted-foreground">
              <Filter className="h-3.5 w-3.5" /> Sorted by book order
            </span>
          </div>
          <div className="grid grid-cols-2 gap-3">
            {TOPICS.map((t, i) => {
              const on = [1, 2, 6].includes(i);
              return (
                <div
                  key={t.t}
                  className={cn(
                    "rounded-2xl border bg-card p-4",
                    on ? "border-primary bg-secondary/60" : "border-border",
                  )}
                >
                  <div className="flex items-start gap-3">
                    <span className="mt-0.5 font-display text-lg text-muted-foreground">
                      {t.n}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[15px] font-semibold leading-tight">
                        {t.s}
                      </p>
                      <p className="mt-0.5 truncate text-xs text-muted-foreground">{t.t}</p>
                      <div className="mt-2.5 flex items-center gap-2">
                        <span className="rounded-full bg-surface px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
                          {t.tag}
                        </span>
                        <span className="text-[10px] text-muted-foreground">
                          {t.sec} sections
                        </span>
                      </div>
                    </div>
                    <span
                      className={cn(
                        "flex h-5 w-5 items-center justify-center rounded-md border",
                        on
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-border",
                      )}
                    >
                      {on ? <Check className="h-3.5 w-3.5" /> : null}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </Frame>
  );
}

function Screen3() {
  return (
    <Frame id="s3" nav="Study">
      <Head
        eyebrow="Step 2 · Learn"
        title="Monopoly"
        description="Chapter 3 — All Happy Companies Are Different · Zero to One, pages 24–34"
      />
      <div className="grid grid-cols-[1fr_320px] gap-5">
        <Card className="p-6">
          <div className="flex items-center gap-2">
            <span className="rounded-full bg-highlight/30 px-3 py-1 text-[11px] font-semibold">
              Beginner explanation
            </span>
            <span className="rounded-full bg-surface px-3 py-1 text-[11px] text-muted-foreground">
              Grounded in 12 sections of your book
            </span>
          </div>
          <div className="prose-book mt-3 text-sm">
            <p>
              <strong>The simple idea:</strong> Thiel argues that a monopoly is not a villain
              — it is what happens when a company is so much better at one thing that nobody
              else is really doing it. Competition means many companies fighting over the same
              customers, and that fight eats the profit.
            </p>
            <p>
              <strong>An analogy:</strong> Ten identical coffee carts on one street drop prices
              until nobody makes money. The only espresso bar inside an airport terminal keeps
              its margin — it owns its small world.
            </p>
            <p>
              <strong>A business example:</strong> Google owns search, so it funds decade-long
              bets. Airlines carry far more passengers, yet keep almost none of the value they
              create because they compete on price alone.
            </p>
            <p>
              <strong>Why it matters:</strong> Monopolise a small market you can dominate, then
              expand outward — Thiel's route from zero to one.
            </p>
          </div>
          <div className="mt-4 rounded-2xl bg-surface p-3.5">
            <p className="flex items-center gap-2 text-xs font-semibold">
              <Quote className="h-3.5 w-3.5" /> From your book
            </p>
            <p className="mt-1.5 text-sm italic text-muted-foreground">
              “All happy companies are different: each one earns a monopoly by solving a
              unique problem. All failed companies are the same: they failed to escape
              competition.”
            </p>
            <p className="mt-1.5 text-xs text-muted-foreground">Page 24 · Chapter 3</p>
          </div>
          <div className="mt-3 rounded-2xl border border-border p-3.5">
            <p className="text-sm text-muted-foreground">
              I don't understand why monopoly is better than competition.
            </p>
            <div className="mt-3 flex items-center gap-3">
              <span className={PRIMARY_BTN}>
                <Send className="h-4 w-4" /> Explain this
              </span>
              <span className="text-xs text-muted-foreground">
                ⌘ + Enter to send · answers use only this topic's pages
              </span>
            </div>
          </div>
        </Card>

        <div className="space-y-4">
          <Card className="p-5">
            <p className="text-sm font-semibold">Topics in this session</p>
            <div className="mt-3 space-y-2">
              {[
                ["Monopoly", true],
                ["Competition", false],
                ["Distribution", false],
              ].map(([t, on]) => (
                <div
                  key={t as string}
                  className={cn(
                    "rounded-xl px-3 py-2 text-sm",
                    on
                      ? "bg-primary text-primary-foreground"
                      : "bg-surface text-muted-foreground",
                  )}
                >
                  {t as string}
                </div>
              ))}
            </div>
          </Card>
          <Card className="p-5">
            <p className="flex items-center gap-2 text-sm font-semibold">
              <Lightbulb className="h-4 w-4 text-highlight" /> Key takeaways
            </p>
            <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
              <li>• Competition drives profits toward zero.</li>
              <li>• Monopolies fund long-term innovation.</li>
              <li>• Start small, own a niche, then scale.</li>
            </ul>
          </Card>
          <Card className="p-5">
            <p className="text-sm font-semibold">Suggested next</p>
            <p className="mt-2 text-sm text-muted-foreground">
              Competition — it directly contrasts with what you just read.
            </p>
            <span className={cn(GHOST_BTN, "mt-3 w-full justify-center")}>
              Study Competition <ArrowRight className="h-4 w-4" />
            </span>
          </Card>
        </div>
      </div>
    </Frame>
  );
}

function Screen4() {
  return (
    <Frame id="s4" nav="Study">
      <Head
        eyebrow="Step 2 · Ask anything"
        title="Ask anything about this book"
        description="Every answer is retrieved from the pages of Zero to One that belong to your selected topic."
      />
      <div className="grid grid-cols-[1fr_320px] gap-5">
        <Card className="flex h-[540px] flex-col p-5">
          <div className="flex items-center gap-2 border-b border-border pb-4">
            <MessageCircleQuestion className="h-4 w-4" />
            <p className="text-sm font-semibold">Topic: Competition</p>
            <span className="ml-auto rounded-full bg-surface px-3 py-1 text-[11px] text-muted-foreground">
              Answers grounded in Zero to One
            </span>
          </div>
          <div className="mt-4 flex-1 space-y-4 overflow-hidden">
            <div className="flex justify-end">
              <p className="max-w-[76%] rounded-2xl rounded-br-md bg-primary px-4 py-3 text-sm text-primary-foreground">
                Why does Peter Thiel argue that competition destroys profits?
              </p>
            </div>
            <div className="rounded-2xl bg-surface p-4">
              <div className="prose-book text-sm">
                <p>
                  Because in a perfectly competitive market, no company has anything the
                  others don't. Thiel's argument runs in three steps:
                </p>
                <p>
                  <strong>1. Identical offers force price wars.</strong> If customers see no
                  difference, the only lever left is price, and prices fall to the cost of
                  production.
                </p>
                <p>
                  <strong>2. Zero margin means zero slack.</strong> With no profit above cost,
                  a firm cannot fund research, long-term bets or better pay — it survives, but
                  it never creates something new.
                </p>
                <p>
                  <strong>3. The airline example.</strong> U.S. airlines carried millions of
                  passengers and kept almost none of the value; Google, a monopoly in search,
                  kept a large share of a smaller market.
                </p>
                <p>
                  So competition isn't proof of a healthy market — it's proof nobody has done
                  anything genuinely new.
                </p>
              </div>
              <p className="mt-4 border-t border-border pt-3 text-xs text-muted-foreground">
                From your book: page 24 · Chapter 3 &nbsp;·&nbsp; page 33 · Chapter 4
                &nbsp;·&nbsp; page 38 · Chapter 4
              </p>
            </div>
          </div>
          <div className="mt-4 rounded-2xl border border-border p-4">
            <p className="text-sm text-muted-foreground">
              Then how does a startup escape competition on day one?
            </p>
            <div className="mt-3 flex items-center gap-3">
              <span className={PRIMARY_BTN}>
                <Send className="h-4 w-4" /> Ask
              </span>
              <span className="text-xs text-muted-foreground">
                Only this book is used as a source
              </span>
            </div>
          </div>
        </Card>

        <div className="space-y-4">
          <Card className="p-5">
            <div className="flex items-center gap-3">
              <Cover title="Zero to One" author="Peter Thiel" className="h-[86px] w-[62px]" />
              <div>
                <p className="text-[16px] leading-tight">Zero to One</p>
                <p className="text-xs text-muted-foreground">Peter Thiel</p>
                <p className="mt-1 text-xs text-muted-foreground">612 passages indexed</p>
              </div>
            </div>
          </Card>
          <Card className="p-5">
            <p className="text-sm font-semibold">Sources used</p>
            <div className="mt-3 space-y-2.5">
              {[
                ["p. 24", "All Happy Companies Are Different"],
                ["p. 33", "The Ideology of Competition"],
                ["p. 38", "Rivalry causes us to overemphasise old opportunities"],
              ].map(([p, s]) => (
                <div key={p} className="rounded-xl bg-surface px-3 py-2">
                  <p className="text-xs font-semibold">{p}</p>
                  <p className="text-xs text-muted-foreground">{s}</p>
                </div>
              ))}
            </div>
          </Card>
          <Card className="p-5">
            <p className="text-sm font-semibold">Follow-up ideas</p>
            <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
              <li>• Is competition ever useful?</li>
              <li>• How is Google's monopoly defended?</li>
              <li>• What is a "small market" in practice?</li>
            </ul>
          </Card>
        </div>
      </div>
    </Frame>
  );
}

function Screen5() {
  return (
    <Frame id="s5" nav="Study">
      <Head
        eyebrow="Step 3 · Assessment"
        title="Test whether you actually understood"
        description="Questions are generated from the exact sections you studied, then marked on meaning — not on keywords."
        actions={
          <span className={PRIMARY_BTN}>
            Submit assessment <ArrowRight className="h-4 w-4" />
          </span>
        }
      />
      <div className="grid grid-cols-[300px_1fr] gap-5">
        <Card className="p-5">
          <p className="text-sm font-semibold">Test setup</p>
          <div className="mt-4 space-y-4 text-sm">
            <div>
              <p className="text-xs text-muted-foreground">Topic</p>
              <div className="mt-1.5 rounded-xl border border-primary bg-secondary/60 px-3 py-2 font-medium">
                Monopoly
              </div>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Difficulty</p>
              <div className="mt-1.5 flex gap-1.5">
                {["Easy", "Medium", "Hard"].map((d) => (
                  <span
                    key={d}
                    className={cn(
                      "flex-1 rounded-xl px-2 py-2 text-center text-xs",
                      d === "Medium"
                        ? "bg-primary font-medium text-primary-foreground"
                        : "bg-surface text-muted-foreground",
                    )}
                  >
                    {d}
                  </span>
                ))}
              </div>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Questions</p>
              <div className="mt-1.5 rounded-xl bg-surface px-3 py-2">6 (3 MCQ · 3 written)</div>
            </div>
          </div>
          <div className="mt-5 rounded-2xl bg-surface p-4">
            <p className="text-xs text-muted-foreground">Progress</p>
            <p className="font-display text-3xl">2 / 6</p>
            <div className="mt-2">
              <Bar percent={33} />
            </div>
          </div>
        </Card>

        <div className="space-y-4">
          <Card className="p-6">
            <div className="flex items-center gap-2 text-xs">
              <span className="font-semibold">Question 3</span>
              <span className="rounded-full bg-surface px-2.5 py-0.5 text-muted-foreground">
                Multiple choice
              </span>
              <span className="rounded-full bg-highlight/30 px-2.5 py-0.5 font-medium">
                Medium
              </span>
              <span className="ml-auto tabular-nums text-muted-foreground">5 marks</span>
            </div>
            <p className="mt-2.5 text-[16px] font-medium">
              Which situation best represents a monopoly according to the ideas in Zero to
              One?
            </p>
            <div className="mt-3 space-y-2">
              {[
                ["A", "Four airlines cutting fares on the same route to win passengers", false],
                [
                  "B",
                  "A company that solves a unique problem so well that no substitute exists",
                  true,
                ],
                ["C", "A large firm that acquired its two nearest rivals last year", false],
                ["D", "A restaurant that is the busiest on a street of similar restaurants", false],
              ].map(([k, v, on]) => (
                <div
                  key={k as string}
                  className={cn(
                    "flex items-start gap-3 rounded-2xl border px-4 py-2.5 text-sm",
                    on ? "border-primary bg-secondary/60" : "border-border",
                  )}
                >
                  <span
                    className={cn(
                      "flex h-5 w-5 shrink-0 items-center justify-center rounded-full border text-[11px] font-semibold",
                      on
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border text-muted-foreground",
                    )}
                  >
                    {k as string}
                  </span>
                  <span>{v as string}</span>
                </div>
              ))}
            </div>
          </Card>

          <Card className="p-6">
            <div className="flex items-center gap-2 text-xs">
              <span className="font-semibold">Question 2 · answered</span>
              <span className="rounded-full bg-surface px-2.5 py-0.5 text-muted-foreground">
                Written
              </span>
              <span className="ml-auto flex items-center gap-1.5 rounded-full bg-highlight/30 px-2.5 py-0.5 font-medium">
                <CheckCircle2 className="h-3.5 w-3.5" /> 4 / 5 · Strong
              </span>
            </div>
            <p className="mt-2.5 text-sm font-medium">
              In your own words, why does Thiel say "competition is for losers"?
            </p>
            <p className="mt-2 rounded-2xl bg-surface p-3.5 text-sm text-muted-foreground">
              Because when companies sell the same thing, they compete on price and lose their
              margin, so nobody has money left to build anything new.
            </p>
            <p className="mt-3 text-sm">
              <span className="font-medium">Feedback: </span>
              <span className="text-muted-foreground">
                Correct on the profit mechanism. To reach full marks, add the second half of
                Thiel's argument — monopoly profits are what fund long-term innovation.
              </span>
            </p>
          </Card>
        </div>
      </div>
    </Frame>
  );
}

function Screen6() {
  const mastery = [
    ["Monopoly", 92],
    ["Competition", 68],
    ["Last Mover Advantage", 74],
    ["Secrets", 55],
    ["Distribution", 41],
  ] as const;
  return (
    <Frame id="s6" nav="Progress">
      <Head
        eyebrow="Progress"
        title="BookCognitio remembers what you understood"
        description="Mastery per topic, assessment history and what to revise next — updated after every session."
      />
      <div className="grid grid-cols-4 gap-4">
        {[
          ["Overall mastery", "71%", "+9% this week", <TrendingUp key="a" className="h-4 w-4" />],
          ["Book progress", "62%", "Zero to One · 9 of 14 topics", <BookOpen key="b" className="h-4 w-4" />],
          ["Assessments", "8", "Avg. score 76%", <Target key="c" className="h-4 w-4" />],
          ["Study streak", "12 days", "Longest: 19 days", <Sparkles key="d" className="h-4 w-4" />],
        ].map(([label, value, sub, icon]) => (
          <Card key={label as string} className="p-5">
            <p className="flex items-center gap-2 text-xs text-muted-foreground">
              {icon as ReactNode} {label as string}
            </p>
            <p className="mt-1.5 font-display text-[32px] leading-none">{value as string}</p>
            <p className="mt-1.5 text-xs text-muted-foreground">{sub as string}</p>
          </Card>
        ))}
      </div>

      <div className="mt-4 grid grid-cols-[1fr_360px] gap-4">
        <Card className="p-6">
          <p className="text-sm font-semibold">Topic mastery — Zero to One</p>
          <div className="mt-3.5 space-y-3">
            {mastery.map(([t, p]) => (
              <div key={t}>
                <div className="mb-1.5 flex justify-between text-sm">
                  <span>{t}</span>
                  <span className="tabular-nums text-muted-foreground">
                    {p}%{" "}
                    <span
                      className={cn(
                        "ml-1 rounded-full px-2 py-0.5 text-[10px] font-semibold",
                        p >= 80
                          ? "bg-highlight/30 text-highlight-foreground"
                          : p >= 60
                            ? "bg-secondary text-muted-foreground"
                            : "bg-destructive/15 text-destructive",
                      )}
                    >
                      {p >= 80 ? "Mastered" : p >= 60 ? "Solid" : "Needs work"}
                    </span>
                  </span>
                </div>
                <Bar percent={p} />
              </div>
            ))}
          </div>
          <div className="mt-4 grid grid-cols-2 gap-4">
            <div className="rounded-2xl bg-surface p-4">
              <p className="text-xs font-semibold">Recently studied</p>
              <ul className="mt-2 space-y-1.5 text-sm text-muted-foreground">
                <li>• Monopoly — today</li>
                <li>• Competition — yesterday</li>
                <li>• Secrets — 3 days ago</li>
              </ul>
            </div>
            <div className="rounded-2xl bg-surface p-4">
              <p className="text-xs font-semibold">Assessment performance</p>
              <ul className="mt-2 space-y-1.5 text-sm text-muted-foreground">
                <li>• Easy — 88%</li>
                <li>• Medium — 74%</li>
                <li>• Hard — 58%</li>
              </ul>
            </div>
          </div>
        </Card>

        <div className="space-y-4">
          <Card className="p-5">
            <p className="flex items-center gap-2 text-sm font-semibold">
              <Lightbulb className="h-4 w-4 text-highlight" /> Recommended next
            </p>
            <p className="mt-2 text-sm text-muted-foreground">
              Review <span className="font-medium text-foreground">Distribution</span> next —
              your mastery is still developing (41%).
            </p>
            <span className={cn(PRIMARY_BTN, "mt-4 w-full justify-center")}>
              Study Distribution <ArrowRight className="h-4 w-4" />
            </span>
            <p className="mt-3 text-xs text-muted-foreground">
              Then retake the Medium assessment to confirm it stuck.
            </p>
          </Card>
          <Card className="p-5">
            <p className="text-sm font-semibold">Needs improvement</p>
            <div className="mt-3 space-y-2">
              {[
                ["Distribution", "41%"],
                ["Secrets", "55%"],
                ["Competition", "68%"],
              ].map(([t, p]) => (
                <div
                  key={t}
                  className="flex items-center justify-between rounded-xl bg-surface px-3 py-2 text-sm"
                >
                  <span>{t}</span>
                  <span className="tabular-nums text-muted-foreground">{p}</span>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </Frame>
  );
}

function Showcase() {
  return (
    <div className="flex w-max flex-col gap-8 bg-surface p-8">
      <Screen1 />
      <Screen2 />
      <Screen3 />
      <Screen4 />
      <Screen5 />
      <Screen6 />
    </div>
  );
}
