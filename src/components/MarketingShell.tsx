import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { Brand } from "./Brand";
import { useAuth } from "@/lib/auth";

export function MarketingShell({ children }: { children: ReactNode }) {
  const { session, loading } = useAuth();
  const signedIn = Boolean(session);

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-40 border-b border-border/60 bg-background/85 backdrop-blur">
        <div className="mx-auto flex w-full max-w-6xl items-center gap-4 px-4 py-3">
          <Brand />
          <nav className="ml-auto flex items-center gap-1 sm:gap-2">
            <Link
              to="/pricing"
              className="rounded-full px-3 py-1.5 text-sm text-muted-foreground no-underline hover:text-foreground"
            >
              Pricing
            </Link>
            {loading ? null : signedIn ? (
              <Link
                to="/dashboard"
                className="rounded-full bg-primary px-4 py-2 text-sm font-medium text-primary-foreground no-underline"
              >
                Open app
              </Link>
            ) : (
              <>
                <Link
                  to="/auth"
                  className="rounded-full px-3 py-1.5 text-sm text-muted-foreground no-underline hover:text-foreground"
                >
                  Sign in
                </Link>
                <Link
                  to="/start"
                  className="rounded-full bg-primary px-4 py-2 text-sm font-medium text-primary-foreground no-underline"
                >
                  Get started
                </Link>
              </>
            )}
          </nav>
        </div>
      </header>
      {children}
      <footer className="border-t border-border/60 py-10">
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center gap-x-6 gap-y-3 px-4 text-sm text-muted-foreground">
          <Brand />
          <span className="ml-auto">
            © {new Date().getFullYear()} BookCognitio
          </span>
          <Link to="/pricing" className="no-underline hover:text-foreground">
            Pricing
          </Link>
          <Link to="/auth" className="no-underline hover:text-foreground">
            Sign in
          </Link>
        </div>
      </footer>
    </div>
  );
}
