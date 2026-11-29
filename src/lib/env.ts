import { z } from "zod";

/**
 * The app's settings, checked once at start-up.
 *
 * Everything here is EXPO_PUBLIC_, which means it is built into the app and
 * readable by anybody who has it. That is fine for these three: the
 * publishable key is meant to be public, and Row Level Security is what
 * protects the data. The Supabase secret key must never appear in this app.
 */
const schema = z.object({
  EXPO_PUBLIC_SUPABASE_URL: z.string().url(),
  EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY: z.string().min(1),
  EXPO_PUBLIC_API_URL: z.string().url(),
});

export const env = schema.parse({
  EXPO_PUBLIC_SUPABASE_URL: process.env.EXPO_PUBLIC_SUPABASE_URL,
  EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY: process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  EXPO_PUBLIC_API_URL: process.env.EXPO_PUBLIC_API_URL,
});
