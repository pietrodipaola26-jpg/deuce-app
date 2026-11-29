import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { api } from "@/lib/api";
import { supabase } from "@/lib/supabase";

/**
 * THE ORGANISER'S SIDE (O3), read as the website's organiser pages read it
 * (Deuce-repo/src/lib/data/organisers.ts and events.ts) and changed only through
 * the /api/mobile/organiser routes (O1). The database decides what an organiser
 * may see and do: its own organisation, events, games and members.
 */

/** The organisation itself: name, acronym, bio, colour. */
export function useMyOrganisation(userId: string | undefined) {
  return useQuery({
    queryKey: ["myOrganisation", userId],
    enabled: !!userId,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("organiser_profile", { p_organiser: userId! });
      if (error) throw new Error("We could not load your organisation.");
      return data?.[0] ?? null;
    },
  });
}

export type OrganiserEvent = {
  id: string;
  title: string | null;
  description: string;
  visibility: "open" | "members";
  state: "active" | "past" | "cancelled";
  gamesCount: number;
  spotsTotal: number;
  spotsTaken: number;
  firstStart: string | null;
  lastEnd: string | null;
};

/** The organiser's own events, newest first, with their state. */
export function useOrganiserEvents(userId: string | undefined) {
  return useQuery({
    queryKey: ["organiserEvents", userId],
    enabled: !!userId,
    queryFn: async (): Promise<OrganiserEvent[]> => {
      const { data, error } = await supabase.rpc("organiser_events");
      if (error) throw new Error("We could not load your events.");
      return (data ?? []).map((e) => ({
        id: e.id,
        title: e.title,
        description: e.description,
        visibility: e.visibility === "members" ? "members" : "open",
        state: e.state === "past" || e.state === "cancelled" ? e.state : "active",
        gamesCount: e.games_count,
        spotsTotal: e.spots_total,
        spotsTaken: e.spots_taken,
        firstStart: e.first_start,
        lastEnd: e.last_end,
      }));
    },
  });
}

export type OrganiserMember = {
  playerId: string;
  first_name: string | null;
  last_name: string | null;
  tint: number;
  status: "requested" | "member";
  requestedAt: string;
  joinedAt: string | null;
};

/** Requests first, then members, each newest first. */
export function useOrganiserMembers(userId: string | undefined) {
  return useQuery({
    queryKey: ["organiserMembers", userId],
    enabled: !!userId,
    queryFn: async (): Promise<OrganiserMember[]> => {
      const { data, error } = await supabase.rpc("organiser_members");
      if (error) throw new Error("We could not load your members.");
      return (data ?? []).flatMap((m) =>
        m.status === "requested" || m.status === "member"
          ? [{
              playerId: m.player_id,
              first_name: m.first_name,
              last_name: m.last_name,
              tint: m.tint,
              status: m.status,
              requestedAt: m.requested_at,
              joinedAt: m.joined_at,
            }]
          : [],
      );
    },
  });
}

/**
 * Every organiser change, then everything an organiser looks at read again:
 * it is a handful of small queries, and a stale list after a change is worse.
 */
export type OrganiserCall = { method: "POST" | "PATCH" | "DELETE"; path: string; body?: unknown };

export function useOrganiserAction() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (call: OrganiserCall) => api<{ id?: string; ok?: boolean }>(call.method, call.path, call.body),
    onSuccess: () => client.invalidateQueries(),
  });
}
