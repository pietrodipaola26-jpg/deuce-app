import { env } from "@/lib/env";
import { supabase } from "@/lib/supabase";

/**
 * Calls to the website's /api/mobile endpoints, the only way the app changes
 * anything. Each one runs the same checks, rate limits and database function
 * as the matching button on the website. The contract is in API.md.
 */

/** Why an account was refused, so the app can send the member to the right screen. */
export type Reason = "signed_out" | "no_profile" | "closed" | "organiser" | "not_organiser" | "onboarding";

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly reason?: Reason,
    readonly fields?: Record<string, string>,
    readonly retryAfterSeconds?: number,
    readonly exists?: boolean,
  ) {
    super(message);
  }
}

type Method = "GET" | "POST" | "PATCH" | "DELETE";

/**
 * One call. Sends the current access token when there is one, and turns any
 * refusal into an ApiError whose message is a sentence the member can read:
 * the server writes those sentences on purpose.
 */
export async function api<T = { ok: true }>(method: Method, path: string, body?: unknown): Promise<T> {
  const {
    data: { session },
  } = await supabase.auth.getSession();

  const response = await fetch(`${env.EXPO_PUBLIC_API_URL}/api/mobile${path}`, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(session ? { Authorization: `Bearer ${session.access_token}` } : {}),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });

  const data: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const d = (data ?? {}) as Record<string, unknown>;
    throw new ApiError(
      typeof d.error === "string" ? d.error : "Something went wrong. Please try again.",
      response.status,
      d.reason as Reason | undefined,
      d.fields as Record<string, string> | undefined,
      typeof d.retryAfterSeconds === "number" ? d.retryAfterSeconds : undefined,
      d.exists === true,
    );
  }
  return data as T;
}

/**
 * Signing in: ask for a code, then trade the code for a session, which is
 * handed to supabase-js so it keeps and refreshes it in the Keychain.
 */
export async function requestCode(email: string, mode: "signup" | "login") {
  return api<{ sent: true; email: string }>("POST", "/auth/code", { email, mode });
}

export async function verifyCode(email: string, code: string) {
  const result = await api<{
    accessToken: string;
    refreshToken: string;
    onboarded: boolean;
    accountType: "player" | "organiser" | null;
  }>("POST", "/auth/verify", { email, code });

  const { error } = await supabase.auth.setSession({
    access_token: result.accessToken,
    refresh_token: result.refreshToken,
  });
  if (error) throw new ApiError("We could not keep you signed in. Please try again.", 500);
  return result;
}
