import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import type { Session, User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";

export type Profile = {
  id: string;
  display_name: string | null;
  profession: string | null;
  onboarding: Record<string, unknown>;
  plan: "free" | "reader" | "deep_reader";
  plan_expires_at: string | null;
};

type AuthCtx = {
  session: Session | null;
  user: User | null;
  profile: Profile | null;
  loading: boolean;
  refreshProfile: () => Promise<void>;
  signOut: () => Promise<void>;
};

const Ctx = createContext<AuthCtx | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);

  const loadProfile = async (userId: string) => {
    const { data } = await supabase
      .from("profiles")
      .select("id, display_name, profession, onboarding, plan, plan_expires_at")
      .eq("id", userId)
      .maybeSingle();
    const row = (data as Profile | null) ?? null;
    if (!row) {
      setProfile(null);
      return;
    }
    // Paid plans are month-to-month with no auto-renewal: treat an elapsed
    // period as Free until the user pays again.
    const expired =
      row.plan !== "free" &&
      (!row.plan_expires_at || new Date(row.plan_expires_at).getTime() <= Date.now());
    setProfile(expired ? { ...row, plan: "free" } : row);
  };

  useEffect(() => {
    let alive = true;
    supabase.auth.getSession().then(async ({ data }) => {
      if (!alive) return;
      setSession(data.session);
      if (data.session?.user) await loadProfile(data.session.user.id);
      if (alive) setLoading(false);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => {
      setSession(s);
      if (s?.user) void loadProfile(s.user.id);
      else setProfile(null);
    });
    return () => {
      alive = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  const value: AuthCtx = {
    session,
    user: session?.user ?? null,
    profile,
    loading,
    refreshProfile: async () => {
      if (session?.user) await loadProfile(session.user.id);
    },
    signOut: async () => {
      await supabase.auth.signOut();
    },
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAuth() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}

export const PLAN_LIMITS: Record<Profile["plan"], { booksPerMonth: number; label: string }> = {
  free: { booksPerMonth: 2, label: "Free" },
  reader: { booksPerMonth: 10, label: "Reader" },
  deep_reader: { booksPerMonth: 30, label: "Deep Reader" },
};
