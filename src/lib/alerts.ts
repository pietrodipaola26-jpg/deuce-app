import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { AppState } from "react-native";

import { api } from "@/lib/api";
import { supabase } from "@/lib/supabase";

/** The member's last 50 alerts, newest first: the website's listNotifications. */
export function useAlerts(userId: string | undefined) {
  return useQuery({
    queryKey: ["alerts", userId],
    enabled: !!userId,
    refetchInterval: 60_000,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("notifications")
        .select("id, kind, body, read_at, created_at, game_id")
        .eq("user_id", userId!)
        .order("created_at", { ascending: false })
        .limit(50);
      if (error) throw new Error("We could not load your alerts.");
      return data ?? [];
    },
  });
}

/**
 * "Did your game happen?" and "rate your game": nothing runs on a schedule, so
 * the website writes these alerts when a member opens a page, and the app does
 * it when they open or come back to the app (the database writes each only
 * once). The alerts are read again afterwards, so the new ones show. A failure
 * is no reason to bother the member: the next opening tries again.
 */
export function useGameNudges(userId: string | undefined) {
  const client = useQueryClient();

  useEffect(() => {
    if (!userId) return;
    const run = async () => {
      try {
        await api("POST", "/notifications/collect");
      } catch (e) {
        console.warn("[alerts] game alerts not collected", e);
      }
      await client.invalidateQueries({ queryKey: ["alerts", userId] });
    };
    void run();
    const app = AppState.addEventListener("change", (state) => {
      if (state === "active") void run();
    });
    return () => app.remove();
  }, [userId, client]);
}

/** Marks every alert as read, through /api/mobile, as opening the website's alerts page does. */
export function useMarkAlertsRead(userId: string | undefined, organiser = false) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: () => api("POST", organiser ? "/organiser/notifications/read" : "/notifications/read"),
    onSettled: () => client.invalidateQueries({ queryKey: ["alerts", userId] }),
  });
}
