import { useQuery } from "@tanstack/react-query";

import { supabase } from "@/lib/supabase";

/**
 * Events (00047), read through the database's own functions as on the website
 * (Deuce-repo/src/lib/data/events.ts): list_events() for the cards, get_event()
 * for one event's page. Whether a player may see an event's games is the
 * database's answer (can_see), and the games themselves come through the games
 * policy, so a members only event shows nothing it should not.
 */
export type EventSports = "tennis" | "padel" | "both";

export type EventCardData = {
  id: string;
  organiserId: string;
  organiserName: string;
  acronym: string;
  tint: number;
  title: string | null;
  description: string;
  visibility: "open" | "members";
  sports: EventSports;
  spotsTotal: number;
  spotsLeft: number;
  canSee: boolean;
};

export type EventPageData = EventCardData & {
  rules: string | null;
  state: "active" | "past" | "cancelled";
  gamesCount: number;
  removed: boolean;
};

const sports = (s: string): EventSports => (s === "tennis" || s === "padel" ? s : "both");

type Row = {
  id: string;
  organiser_id: string;
  organiser_name: string;
  acronym: string;
  tint: number | null;
  title: string | null;
  description: string;
  visibility: string;
  sports: string;
  spots_total: number;
  spots_left: number;
  can_see: boolean;
};

const card = (e: Row): EventCardData => ({
  id: e.id,
  organiserId: e.organiser_id,
  organiserName: e.organiser_name,
  acronym: e.acronym,
  tint: e.tint ?? 0,
  title: e.title,
  description: e.description,
  visibility: e.visibility === "members" ? "members" : "open",
  sports: sports(e.sports),
  spotsTotal: e.spots_total,
  spotsLeft: e.spots_left,
  canSee: e.can_see,
});

/** Every active event, newest first. */
export function useEvents(userId: string | undefined) {
  return useQuery({
    queryKey: ["events", userId],
    enabled: !!userId,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("list_events");
      if (error) throw new Error("We could not load the events.");
      return (data ?? []).map(card);
    },
  });
}

/** One event, or null when it is not on Deuce. */
export function useEvent(id: string | undefined) {
  return useQuery({
    queryKey: ["event", id],
    enabled: !!id,
    queryFn: async (): Promise<EventPageData | null> => {
      const { data, error } = await supabase.rpc("get_event", { p_event: id! });
      if (error) throw new Error("We could not load that event.");
      const e = data?.[0];
      if (!e) return null;
      return {
        ...card(e),
        rules: e.rules,
        state: e.state === "past" || e.state === "cancelled" ? e.state : "active",
        gamesCount: e.games_count,
        removed: e.removed,
      };
    },
  });
}

export function sportsLabel(s: EventSports): string {
  return s === "tennis" ? "Tennis" : s === "padel" ? "Padel" : "Tennis and padel";
}
