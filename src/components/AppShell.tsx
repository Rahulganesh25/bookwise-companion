import { useState, type ReactNode } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { LogOut, Menu, X } from "lucide-react";
import { Brand } from "./Brand";
import { useAuth, PLAN_LIMITS } from "@/lib/auth";
import { cn } from "@/lib/utils";

const NAV = [
  { to: "/dashboard", label: "Dashboard" },
  { to: "/library", label: "My books" },
  { to: "/progress", label: "Progress" },
  { to: "/plan", label: "Plan" },
] as const;

export function AppShell({ children }: { children: ReactNode }) {
  const { profile, user, signOut } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const plan = PLAN_LIMITS[profile?.plan ?? "free"];

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-40 border-b border-border/70 bg-background/85 backdrop-blur">
        <div className="mx-auto flex w-full max-w-6xl items-center gap-4 px-4 py-3">
          <Brand to="/dashboard" />
          <nav className="ml-4 hidden items-center gap-1 md:flex">
            {NAV.map((n) => (
              <Link
                key={n.to}
                to={n.to}
                className="rounded-full px-3 py-1.5 text-sm text-muted-foreground no-underline transition-colors hover:bg-secondary hover:text-foreground"
                activeProps={{ className: "bg-secondary !text-foreground font-medium" }}
              >
                {n.label}
              </Link>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-2">
            <Link
              to="/plan"
              className="hidden rounded-full border border-border px-3 py-1 text-xs font-semibold text-muted-foreground no-underline sm:block"
            >
              {plan.label} plan
            </Link>
            <button
              onClick={async () => {
                await signOut();
                void navigate({ to: "/" });
              }}
              title="Sign out"
              className="hidden items-center gap-1.5 rounded-full px-3 py-1.5 text-sm text-muted-foreground hover:bg-secondary hover:text-foreground md:flex"
            >
              <LogOut className="h-3.5 w-3.5" /> Sign out
            </button>
            <button
              onClick={() => setOpen((o) => !o)}
              className="rounded-lg border border-border p-2 md:hidden"
              aria-label="Menu"
            >
              {open ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>
        {open ? (
          <div className="border-t border-border bg-background px-4 py-3 md:hidden">
            <div className="flex flex-col gap-1">
              {NAV.map((n) => (
                <Link
                  key={n.to}
                  to={n.to}
                  onClick={() => setOpen(false)}
                  className="rounded-lg px-3 py-2 text-sm no-underline"
                  activeProps={{ className: "bg-secondary font-medium" }}
                >
                  {n.label}
                </Link>
              ))}
              <p className="mt-2 px-3 text-xs text-muted-foreground">{user?.email}</p>
              <button
                onClick={async () => {
                  await signOut();
                  void navigate({ to: "/" });
                }}
                className="mt-1 rounded-lg px-3 py-2 text-left text-sm text-muted-foreground"
              >
                Sign out
              </button>
            </div>
          </div>
        ) : null}
      </header>
      {children}
    </div>
  );
}

export function PageHead({
  eyebrow,
  title,
  description,
  actions,
  className,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  actions?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("mx-auto w-full max-w-6xl px-4 pb-2 pt-8 sm:pt-12", className)}>
      {eyebrow ? (
        <p className="mb-2 text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">
          {eyebrow}
        </p>
      ) : null}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl leading-tight sm:text-4xl">{title}</h1>
          {description ? (
            <p className="mt-2 max-w-2xl text-sm text-muted-foreground sm:text-base">
              {description}
            </p>
          ) : null}
        </div>
        {actions}
      </div>
    </div>
  );
}
