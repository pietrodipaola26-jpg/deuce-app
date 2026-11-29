import type { Session } from "@supabase/supabase-js";
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";

import { forgetPushToken } from "@/lib/push";
import { supabase } from "@/lib/supabase";

/**
 * Who is signed in, and how far they have got.
 *
 * The root layout reads `stage` to decide which screens exist at all
 * (Stack.Protected), so a signed out visitor cannot reach the feed and an
 * account that has not onboarded is held on onboarding, as on the website.
 * The database still decides what anybody may actually see or do.
 */
export type Stage = "loading" | "signedOut" | "onboarding" | "member" | "organiser" | "closed";

export type Profile = {
  id: string;
  first_name: string | null;
  last_name: string | null;
  account_type: "player" | "organiser";
  community_id: string;
  tennis_level: number | null;
  padel_level: number | null;
  onboarded_at: string | null;
  banned_at: string | null;
  suspended_at: string | null;
  closed_at: string | null;
};

type SessionState = {
  stage: Stage;
  session: Session | null;
  profile: Profile | null;
  /** Read the profile again, after onboarding or an edit. */
  refresh: () => Promise<void>;
  signOut: () => Promise<void>;
};

const SessionContext = createContext<SessionState | null>(null);

function stageFor(session: Session | null, profile: Profile | null): Stage {
  if (!session) return "signedOut";
  if (!profile) return "loading";
  if (profile.banned_at || profile.suspended_at || profile.closed_at) return "closed";
  if (profile.account_type === "organiser") return "organiser";
  return profile.onboarded_at ? "member" : "onboarding";
}

export function SessionProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [ready, setReady] = useState(false);

  const loadProfile = useCallback(async (userId: string | undefined) => {
    if (!userId) {
      setProfile(null);
      return;
    }
    const { data } = await supabase
      .from("profiles")
      .select("id, first_name, last_name, account_type, community_id, tennis_level, padel_level, onboarded_at, banned_at, suspended_at, closed_at")
      .eq("id", userId)
      .maybeSingle();
    setProfile((data as Profile | null) ?? null);
  }, []);

  useEffect(() => {
    supabase.auth.getSession().then(async ({ data }) => {
      setSession(data.session);
      await loadProfile(data.session?.user.id);
      setReady(true);
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, next) => {
      setSession(next);
      // Not awaited inside the callback: supabase-js warns that awaiting its own
      // calls here can deadlock the client.
      setTimeout(() => void loadProfile(next?.user.id), 0);
    });
    return () => listener.subscription.unsubscribe();
  }, [loadProfile]);

  const value: SessionState = {
    stage: ready ? stageFor(session, profile) : "loading",
    session,
    profile,
    refresh: () => loadProfile(session?.user.id),
    signOut: async () => {
      // First, while the session can still say whose phone this is.
      await forgetPushToken();
      await supabase.auth.signOut();
      setProfile(null);
    },
  };

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession(): SessionState {
  const value = useContext(SessionContext);
  if (!value) throw new Error("useSession must be used inside SessionProvider");
  return value;
}
