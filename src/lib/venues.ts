import { useQuery } from "@tanstack/react-query";

import { supabase } from "@/lib/supabase";
import { kmFromCampus } from "@/lib/venue-facts";

/**
 * The active clubs, as the website's listVenues reads them, nearest to campus
 * first as its form sorts them (clubs without coordinates last).
 */
export function useVenues() {
  return useQuery({
    queryKey: ["venues"],
    staleTime: 10 * 60_000,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("venues")
        .select(
          "id, name, area, address, city, country, surfaces, has_indoor, has_outdoor, covered_in_winter, lat, lon, drive_minutes, facilities, travel, is_verified",
        )
        .eq("is_active", true)
        .order("name", { ascending: true });
      if (error) throw new Error("We could not load the clubs.");
      const far = (v: { lat: number | null; lon: number | null }) => kmFromCampus(v) ?? Infinity;
      return (data ?? []).sort((a, b) => far(a) - far(b));
    },
  });
}

export type Venue = NonNullable<ReturnType<typeof useVenues>["data"]>[number];
