import { isAuthRetryableFetchError, isAuthSessionMissingError, type Session } from "@supabase/supabase-js";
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
 *
 * "unreachable" is a member we could not check (no connection, say): they stay
 * signed in and can try again. Only an account that no longer exists is signed
 * out.
 */
export type Stage =
  | "loading"
  | "unreachable"
  | "signedOut"
  | "onboarding"
  | "member"
  | "organiserOnboarding"
  | "organiser"
  | "closed";

export type Profile = {
  id: string;
  first_name: string | null;
  last_name: string | null;
  /** The avatar colour, 0 to 7. */
  tint: number;
  account_type: "player" | "organiser";
  community_id: string;
  tennis_level: number | null;
  padel_level: number | null;
  onboarded_at: string | null;
  banned_at: string | null;
  suspended_at: string | null;
  closed_at: string | null;
  /** A student moderator (M2): the queue, decisions and numbers. */
  is_moderator: boolean;
  /** An organiser whose organisation is set up (O3). Always false for a player. */
  has_organisation?: boolean;
};

type SessionState = {
  stage: Stage;
  session: Session | null;
  profile: Profile | null;
  /** Read the profile again, after onboarding or an edit. */
  refresh: () => Promise<void>;
  /** From "unreachable": read the saved session and the profile again. */
  retry: () => Promise<void>;
  signOut: () => Promise<void>;
};

const SessionContext = createContext<SessionState | null>(null);

function stageFor(session: Session | null, profile: Profile | null, failed: boolean): Stage {
  if (!session) return failed ? "unreachable" : "signedOut";
  // A profile left over from another account counts as none.
  if (!profile || profile.id !== session.user.id) return failed ? "unreachable" : "loading";
  if (profile.banned_at || profile.suspended_at || profile.closed_at) return "closed";
  if (profile.account_type === "organiser") return profile.has_organisation ? "organiser" : "organiserOnboarding";
  return profile.onboarded_at ? "member" : "onboarding";
}

/**
 * True only when the auth server says the account behind this session is gone.
 * Any other answer, or none, is no reason to sign anybody out.
 */
async function accountIsGone(): Promise<boolean> {
  try {
    const { error } = await supabase.auth.getUser();
    return !!error && (error.code === "user_not_found" || isAuthSessionMissingError(error));
  } catch {
    return false;
  }
}

/** This phone forgets the account, and the sign in screen follows. */
async function leave(options?: { scope: "local" }) {
  // First, while the session can still say whose phone this is.
  await forgetPushToken();
  await supabase.auth.signOut(options);
}

export function SessionProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [ready, setReady] = useState(false);
  // The saved session could not be renewed, or the profile could not be read.
  const [authFailed, setAuthFailed] = useState(false);
  const [profileFailed, setProfileFailed] = useState(false);

  const loadProfile = useCallback(async (userId: string | undefined) => {
    if (!userId) {
      setProfile(null);
      setProfileFailed(false);
      return;
    }
    const { data, error } = await supabase
      .from("profiles")
      .select("id, first_name, last_name, tint, account_type, community_id, tennis_level, padel_level, onboarded_at, banned_at, suspended_at, closed_at, is_moderator")
      .eq("id", userId)
      .maybeSingle();
    if (data) {
      // An organiser sets up its organisation before anything else (O3).
      let has_organisation = false;
      if (data.account_type === "organiser") {
        const { data: org } = await supabase.from("organisers").select("id").eq("id", userId).maybeSingle();
        has_organisation = !!org;
      }
      setProfile({ ...(data as Profile), has_organisation });
      setProfileFailed(false);
      return;
    }
    // No row and no error: the account may have been deleted, on the website say.
    if (!error && (await accountIsGone())) {
      await leave({ scope: "local" });
      return;
    }
    // A profile already read stays: a member is not thrown out by a bad moment.
    setProfileFailed(true);
  }, []);

  const restore = useCallback(async () => {
    try {
      const { data, error } = await supabase.auth.getSession();
      // An expired session with no connection comes back as none, but it is
      // still in the Keychain: that is not signed out.
      setAuthFailed(!data.session && isAuthRetryableFetchError(error));
      setSession(data.session);
      await loadProfile(data.session?.user.id);
    } catch (e) {
      console.warn("[session] could not restore", e);
      setAuthFailed(true);
    }
  }, [loadProfile]);

  useEffect(() => {
    void supabase.auth
      .initialize()
      .then(restore)
      .finally(() => setReady(true));

    const { data: listener } = supabase.auth.onAuthStateChange((event, next) => {
      // The first event says "no session" even when it only failed to renew.
      if (next || event === "SIGNED_OUT") setAuthFailed(false);
      setSession(next);
      // Not awaited inside the callback: supabase-js warns that awaiting its own
      // calls here can deadlock the client.
      setTimeout(() => void loadProfile(next?.user.id), 0);
    });
    return () => listener.subscription.unsubscribe();
  }, [restore, loadProfile]);

  const value: SessionState = {
    stage: ready ? stageFor(session, profile, session ? profileFailed : authFailed) : "loading",
    session,
    profile,
    refresh: () => loadProfile(session?.user.id),
    retry: restore,
    signOut: async () => {
      await leave();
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
