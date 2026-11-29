import { createClient } from "@supabase/supabase-js";
import { AppState } from "react-native";

import { env } from "@/lib/env";
import { secureStorage } from "@/lib/secure-storage";
import type { Database } from "@/types/database.types";

/**
 * The one Supabase client in the app.
 *
 * Publishable key plus the member's own session, so every read runs as that
 * person and Row Level Security decides what they see, exactly as on the
 * website. The app READS through this client (feeds, a game, threads, alerts,
 * profiles) and listens to Realtime for new messages.
 *
 * It does not WRITE through it. Every change goes through /api/mobile (see
 * src/lib/api.ts), where the website's rate limits and checks apply. Writing
 * here directly would work, because the database allows it, and would skip
 * those limits.
 */
export const supabase = createClient<Database>(env.EXPO_PUBLIC_SUPABASE_URL, env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY, {
  auth: {
    storage: secureStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});

/**
 * Refresh the session only while the app is on screen. Supabase's own advice
 * for React Native: a timer running in the background is suspended by iOS
 * anyway, and the refresh then happens late.
 */
AppState.addEventListener("change", (state) => {
  if (state === "active") supabase.auth.startAutoRefresh();
  else supabase.auth.stopAutoRefresh();
});
