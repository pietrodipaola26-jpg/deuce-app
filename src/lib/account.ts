import { File, Paths } from "expo-file-system";
import * as Sharing from "expo-sharing";
import { useState } from "react";

import { api, ApiError } from "@/lib/api";
import { env } from "@/lib/env";
import { useSession } from "@/lib/session";
import { supabase } from "@/lib/supabase";

/**
 * DOWNLOAD MY DATA AND DELETE MY ACCOUNT, for every screen that offers them:
 * a player's settings, an organiser's settings (download only; an organiser
 * deletes through DELETE /organiser), and a closed or suspended account, whose
 * right to both does not lapse with the decision (the website's /closed page).
 * Both endpoints take any signed in account.
 */
export function useMyData() {
  const { signOut } = useSession();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<"export" | "delete" | null>(null);

  async function exportData() {
    setError(null);
    setBusy("export");
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      const response = await fetch(`${env.EXPO_PUBLIC_API_URL}/api/mobile/export`, {
        headers: session ? { Authorization: `Bearer ${session.access_token}` } : {},
      });
      if (!response.ok) {
        const body = (await response.json().catch(() => null)) as { error?: string } | null;
        throw new Error(body?.error ?? "We could not build your file just now. Please try again.");
      }
      const day = new Date().toISOString().slice(0, 10);
      const file = new File(Paths.cache, `deuce-my-data-${day}.json`);
      if (file.exists) file.delete();
      file.write(await response.text());
      await Sharing.shareAsync(file.uri, { mimeType: "application/json", dialogTitle: "Your Deuce data" });
    } catch (e) {
      setError(e instanceof Error ? e.message : "We could not build your file just now.");
    } finally {
      setBusy(null);
    }
  }

  // Opens the confirmation (components/confirm-delete.tsx); the screen renders
  // it while `asking` is true, with PLAYER_DELETE's words and deleteAccount.
  const [asking, setAsking] = useState(false);
  const confirmDelete = () => setAsking(true);
  const closeDelete = () => setAsking(false);

  async function deleteAccount() {
    setBusy("delete");
    try {
      await api("DELETE", "/account");
      await signOut();
    } catch (e) {
      setBusy(null);
      throw new Error(e instanceof ApiError ? e.message : "We could not delete your account just now. Please try again.");
    }
  }

  return { error, setError, busy, exportData, asking, confirmDelete, closeDelete, deleteAccount };
}

/** What the player's deletion says: the same words the prompt had. */
export const PLAYER_DELETE = {
  title: "Delete my account",
  message:
    "This is immediate and cannot be undone. Your profile, your seats in upcoming games, the messages you wrote, and the ratings you gave are all deleted. If you are hosting a game, cancel it first so the others are told.",
  confirmLabel: "Delete my account for good",
  keepLabel: "Keep my account",
  mismatch: "Type DELETE, in capitals, to delete your account.",
};
