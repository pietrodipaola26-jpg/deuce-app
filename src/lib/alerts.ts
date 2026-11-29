import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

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

/** Marks every alert as read, through /api/mobile, as opening the website's alerts page does. */
export function useMarkAlertsRead(userId: string | undefined) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: () => api("POST", "/notifications/read"),
    onSettled: () => client.invalidateQueries({ queryKey: ["alerts", userId] }),
  });
}
