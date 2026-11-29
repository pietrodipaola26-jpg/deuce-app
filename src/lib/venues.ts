import { useQuery } from "@tanstack/react-query";

import { supabase } from "@/lib/supabase";

/** The active clubs, as the website's listVenues reads them. */
export function useVenues() {
  return useQuery({
    queryKey: ["venues"],
    staleTime: 10 * 60_000,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("venues")
        .select("id, name, area, surfaces, travel, is_verified")
        .eq("is_active", true)
        .order("name", { ascending: true });
      if (error) throw new Error("We could not load the clubs.");
      return data ?? [];
    },
  });
}

export type Venue = NonNullable<ReturnType<typeof useVenues>["data"]>[number];
