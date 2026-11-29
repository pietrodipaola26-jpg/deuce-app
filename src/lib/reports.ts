import { useQuery } from "@tanstack/react-query";

import { supabase } from "@/lib/supabase";

/**
 * Everybody the member has shared a game with, once each, with their most recent
 * game: the website's listPeopleIHavePlayedWith. You can report somebody you
 * played with, not somebody you only saw in a feed.
 */
export function usePlayedWith(userId: string | undefined) {
  return useQuery({
    queryKey: ["played-with", userId],
    enabled: !!userId,
    queryFn: async () => {
      const failed = new Error("We could not load the people you have played with. Pull down to try again.");
      const seats = await supabase.from("game_players").select("game_id").eq("player_id", userId!);
      if (seats.error) throw failed;
      const ids = (seats.data ?? []).map((s) => s.game_id);
      if (ids.length === 0) return [];

      const { data, error } = await supabase
        .from("game_players")
        .select(
          "game_id, player_id, profile:profiles!inner ( id, first_name, last_name, tint ), game:games!inner ( id, sport, venue:venues!inner ( name ) )",
        )
        .in("game_id", ids)
        .neq("player_id", userId!)
        .order("joined_at", { ascending: false });
      if (error) throw failed;

      // One entry per person; the most recent game is the context a moderator wants.
      const seen = new Set<string>();
      return (data ?? []).flatMap((row) => {
        if (seen.has(row.player_id)) return [];
        seen.add(row.player_id);
        return [
          {
            ...row.profile,
            lastGameId: row.game.id,
            lastGameLabel: `${row.game.sport === "tennis" ? "Tennis" : "Padel"} at ${row.game.venue.name}`,
          },
        ];
      });
    },
  });
}

/** The reports the member has sent, newest first: the website's listMyReports. */
export function useMyReports(userId: string | undefined) {
  return useQuery({
    queryKey: ["my-reports", userId],
    enabled: !!userId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("reports")
        .select("id, reason, status, created_at, subject:profiles!reports_subject_id_fkey ( first_name, last_name )")
        .eq("reporter_id", userId!)
        .order("created_at", { ascending: false })
        .limit(20);
      if (error) throw new Error("We could not load your reports. Pull down to try again.");
      return data ?? [];
    },
  });
}
