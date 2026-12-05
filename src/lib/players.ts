import { useQuery } from "@tanstack/react-query";

import { supabase } from "@/lib/supabase";

/**
 * A player's profile and record, read through Supabase. The database decides
 * which numbers another member may see (00037): the rating, games played and
 * games hosted to everybody, the rest (reliability, no_shows, late withdrawals,
 * reports) only to the player themself, so for anybody else those come back null.
 */
export function usePlayer(id: string | undefined) {
  return useQuery({
    queryKey: ["player", id],
    enabled: !!id,
    queryFn: async () => {
      const [{ data: profile }, { data: stats }] = await Promise.all([
        supabase
          .from("profiles")
          .select(
            "id, first_name, last_name, tint, tennis_level, padel_level, languages, programme, study_year, bio, suspended_at, suspended_reason, banned_at",
          )
          .eq("id", id!)
          .maybeSingle(),
        supabase.from("player_stats").select("*").eq("player_id", id!).maybeSingle(),
      ]);
      return { profile, stats };
    },
  });
}
