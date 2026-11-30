import { File, Paths } from "expo-file-system";
import * as Sharing from "expo-sharing";
import { useState } from "react";
import { Alert } from "react-native";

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

  function confirmDelete() {
    Alert.prompt(
      "Delete my account",
      "This is immediate and cannot be undone. Your profile, your seats in upcoming games, the messages you wrote, and the ratings you gave are all deleted. If you are hosting a game, cancel it first so the others are told.\n\nType DELETE to confirm.",
      [
        { text: "Keep my account", style: "cancel" },
        {
          text: "Delete my account for good",
          style: "destructive",
          onPress: async (typed?: string) => {
            if (typed?.trim() !== "DELETE") {
              setError("Type DELETE, in capitals, to delete your account.");
              return;
            }
            setBusy("delete");
            try {
              await api("DELETE", "/account");
              await signOut();
            } catch (e) {
              setError(e instanceof ApiError ? e.message : "We could not delete your account just now. Please try again.");
              setBusy(null);
            }
          },
        },
      ],
      "plain-text",
    );
  }

  return { error, setError, busy, exportData, confirmDelete };
}
