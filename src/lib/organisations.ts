import { useQuery } from "@tanstack/react-query";

import { supabase } from "@/lib/supabase";

/**
 * Organisations and the member's status in each (00045): the website's
 * listOrganisations. The database function orders them: requested, then
 * member, then the rest.
 */
export function useOrganisations(userId: string | undefined) {
  return useQuery({
    queryKey: ["organisations", userId],
    enabled: !!userId,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("list_organisers");
      if (error) throw new Error("We could not load the organisations.");
      return data ?? [];
    },
  });
}
