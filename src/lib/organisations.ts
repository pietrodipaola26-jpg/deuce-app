import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { api } from "@/lib/api";
import { supabase } from "@/lib/supabase";

/**
 * Organisations and the member's status in each (00045): the website's
 * listOrganisations and getOrganisation. The database functions order them
 * (requested, then member, then the rest) and decide what a player may see: a
 * count of members, never who they are.
 */
export type MembershipStatus = "requested" | "member" | null;

export const membershipStatus = (v: string | null): MembershipStatus =>
  v === "requested" || v === "member" ? v : null;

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

/** The organisations a player belongs to, for their profile (the website's listPlayerOrganisations). Requests are not shown. */
export function usePlayerOrganisations(playerId: string | undefined) {
  return useQuery({
    queryKey: ["playerOrganisations", playerId],
    enabled: !!playerId,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("player_organisations", { p_player: playerId! });
      if (error) throw new Error("We could not load the memberships.");
      return data ?? [];
    },
  });
}

/** One organisation's public profile, or null when it is not on Deuce. */
export function useOrganisation(id: string | undefined) {
  return useQuery({
    queryKey: ["organisation", id],
    enabled: !!id,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("organiser_profile", { p_organiser: id! });
      if (error) throw new Error("We could not load that organisation.");
      return data?.[0] ?? null;
    },
  });
}

/** Ask to join, or withdraw the request, or leave: /api/mobile/organisations/:id/membership. */
export function useMembership(organiserId: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (join: boolean) => api(join ? "POST" : "DELETE", `/organisations/${organiserId}/membership`),
    onSuccess: () => {
      client.invalidateQueries({ queryKey: ["organisation", organiserId] });
      client.invalidateQueries({ queryKey: ["organisations"] });
      client.invalidateQueries({ queryKey: ["events"] });
      client.invalidateQueries({ queryKey: ["event"] });
      client.invalidateQueries({ queryKey: ["eventGames"] });
      client.invalidateQueries({ queryKey: ["player"] });
    },
  });
}
