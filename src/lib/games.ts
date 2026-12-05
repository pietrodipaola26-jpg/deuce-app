import type { QueryData } from "@supabase/supabase-js";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { api } from "@/lib/api";
import { milanDayRange, timeOfDay, type TimeOfDay } from "@/lib/format";
import { ANSWER_HOURS, gameState } from "@/lib/lifecycle";
import { supabase } from "@/lib/supabase";

/**
 * Games, read through Supabase with the member's own session, so Row Level
 * Security decides what they see, exactly as on the website. The select is the
 * website's (Deuce-repo/src/lib/data/games.ts, GAME_SELECT): an event's game
 * carries its organiser, who hosts without a seat (00046), and its event. Every change goes through /api/mobile.
 */
const GAME_SELECT = `
  id, host_id, event_id, sport, surface, indoor, starts_at, minutes,
  level_min, level_max, spots, taken, waiting, price_cents, court_booked, title, note, provides,
  status, cancelled_at, cancelled_reason, cancelled_by_moderator, filled_at, completed_at, not_played_at,
  venue:venues!inner ( id, name, area, address, travel, phone, booking_url, contact_source, is_active, is_verified, lat, lon ),
  players:game_players ( player_id, is_host, attendance,
    profile:profiles!inner ( id, first_name, last_name, tint, tennis_level, padel_level ) ),
  organiser:host_organiser ( id, name, acronym, tint ),
  event:org_events ( id, title, visibility )
` as const;

const gameQuery = () => supabase.from("games").select(GAME_SELECT);

export type Game = QueryData<ReturnType<typeof gameQuery>>[number];

export type FeedFilters = {
  sport?: "tennis" | "padel";
  /** Games whose range includes this level. Takes the place of fitsMe. */
  level?: number;
  /** A Milan date, "2026-11-17". */
  day?: string;
  /** When in the day the game starts, Milan time. */
  time?: TimeOfDay;
  /** Only games with a seat free. */
  openOnly?: boolean;
  /** The member's own levels, to show only games they could join. */
  fitsMe?: { tennis: number | null; padel: number | null };
};

/** Upcoming games in the member's community, soonest first: the website's listUpcomingGames. */
export function useFeed(communityId: string | undefined, filters: FeedFilters) {
  return useQuery({
    queryKey: ["feed", communityId, filters],
    enabled: !!communityId,
    queryFn: async () => {
      let query = gameQuery()
        .eq("community_id", communityId!)
        .neq("status", "cancelled")
        .gt("starts_at", new Date().toISOString())
        .order("starts_at", { ascending: true })
        // More rows when the time of day is filtered here rather than in the
        // query, so a morning filter still finds mornings beyond the first 60.
        .limit(filters.time ? 300 : 60);

      if (filters.sport) query = query.eq("sport", filters.sport);
      if (filters.day) {
        const { from, to } = milanDayRange(filters.day);
        query = query.gte("starts_at", from.toISOString()).lt("starts_at", to.toISOString());
      }
      if (filters.openOnly) query = query.eq("status", "open");
      // A level matches when the game's range includes it, not only when equal.
      if (filters.level !== undefined) {
        query = query.lte("level_min", filters.level).gte("level_max", filters.level);
      } else if (filters.fitsMe) {
        const { tennis, padel } = filters.fitsMe;
        const clauses: string[] = [];
        if (tennis != null) clauses.push(`and(sport.eq.tennis,level_min.lte.${tennis},level_max.gte.${tennis})`);
        if (padel != null) clauses.push(`and(sport.eq.padel,level_min.lte.${padel},level_max.gte.${padel})`);
        if (clauses.length > 0) query = query.or(clauses.join(","));
      }

      const { data, error } = await query;
      if (error) throw new Error("We could not load the games. Pull down to try again.");
      // The hour in Milan is not something the API can filter on, so the time of
      // day is applied here.
      const rows = data ?? [];
      return filters.time ? rows.filter((g) => timeOfDay(g.starts_at) === filters.time).slice(0, 60) : rows;
    },
  });
}

export function useGame(id: string | undefined) {
  return useQuery({
    queryKey: ["game", id],
    enabled: !!id,
    queryFn: async () => {
      const { data, error } = await gameQuery().eq("id", id!).maybeSingle();
      if (error) throw new Error("We could not load that game.");
      return data;
    },
  });
}

/** An event's games, soonest first (00047): the website's listEventGames. */
export function useEventGames(eventId: string | undefined, enabled = true) {
  return useQuery({
    queryKey: ["eventGames", eventId],
    enabled: !!eventId && enabled,
    queryFn: async () => {
      const { data, error } = await gameQuery().eq("event_id", eventId!).order("starts_at", { ascending: true });
      if (error) throw new Error("We could not load the event's games.");
      return data ?? [];
    },
  });
}

/** Where the member is on a game's waiting list, or null. */
export function useWaitlistPosition(id: string | undefined, enabled: boolean) {
  return useQuery({
    queryKey: ["waitlist", id],
    enabled: !!id && enabled,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("my_waitlist_position", { p_game_id: id! });
      if (error) return null;
      return data ?? null;
    },
  });
}

type SeatAction =
  | { kind: "join" }
  | { kind: "leave"; safety?: boolean }
  | { kind: "joinWaitlist" }
  | { kind: "leaveWaitlist" }
  | { kind: "cancel"; reason?: string };

/**
 * Every change to a seat, through the website's endpoints, then the feed and
 * the game read again so the screen shows what the database now says.
 */
export function useSeatAction(id: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async (action: SeatAction): Promise<{ message?: string }> => {
      switch (action.kind) {
        case "join": {
          const r = await api<{ seated: boolean; message?: string }>("POST", `/games/${id}/seat`);
          return { message: r.message };
        }
        case "leave":
          await api("DELETE", `/games/${id}/seat`, { safety: action.safety === true });
          return {};
        case "joinWaitlist":
          return api<{ message?: string }>("POST", `/games/${id}/waitlist`);
        case "leaveWaitlist":
          await api("DELETE", `/games/${id}/waitlist`);
          return {};
        case "cancel":
          await api("POST", `/games/${id}/cancel`, { reason: action.reason ?? "" });
          return {};
      }
    },
    onSettled: () => {
      client.invalidateQueries({ queryKey: ["game", id] });
      client.invalidateQueries({ queryKey: ["waitlist", id] });
      client.invalidateQueries({ queryKey: ["feed"] });
      client.invalidateQueries({ queryKey: ["eventGames"] });
      client.invalidateQueries({ queryKey: ["event"] });
      client.invalidateQueries({ queryKey: ["events"] });
    },
  });
}

/** The games the member is in: the website's listMyGames. */
async function listMyGames(userId: string, failed: Error): Promise<Game[]> {
  const { data: seats, error } = await supabase.from("game_players").select("game_id").eq("player_id", userId);
  if (error) throw failed;
  const ids = (seats ?? []).map((s) => s.game_id);
  if (ids.length === 0) return [];

  // A day past the answer window, so a game that ended late on its start day is
  // still fetched on the last day its players can answer.
  const cutoff = new Date(Date.now() - (ANSWER_HOURS + 24) * 3_600_000).toISOString();
  const [newer, older] = await Promise.all([
    gameQuery().in("id", ids).gte("starts_at", cutoff).order("starts_at", { ascending: true }),
    gameQuery().in("id", ids).lt("starts_at", cutoff).order("starts_at", { ascending: false }).limit(30),
  ]);
  if (newer.error || older.error) throw failed;
  return [...(newer.data ?? []), ...(older.data ?? [])];
}

/** How many people the member has already rated in each game: myRatedCounts. */
async function myRatedCounts(userId: string, gameIds: string[], failed: Error) {
  const counts = new Map<string, number>();
  if (gameIds.length === 0) return counts;
  const { data, error } = await supabase.from("ratings").select("game_id").eq("rater_id", userId).in("game_id", gameIds);
  // Without the counts every played game would claim to be unrated.
  if (error) throw failed;
  for (const r of data ?? []) counts.set(r.game_id, (counts.get(r.game_id) ?? 0) + 1);
  return counts;
}

/** How many games each row of Home shows. */
const HOME_ROW = 6;

/**
 * Home's two rows: the next games the member is in, and the recent ones, with
 * how many people they have already rated in each played one. The queries are
 * the website's listMyGames and myRatedCounts, and the sorting its Home page's.
 */
export function useHomeGames(userId: string | undefined) {
  return useQuery({
    queryKey: ["mine", userId, "home"],
    enabled: !!userId,
    queryFn: async () => {
      const failed = new Error("We could not load your games. Pull down to try again.");
      const games = await listMyGames(userId!, failed);
      const upcoming: Game[] = [];
      const past: Game[] = [];
      for (const g of games) {
        const s = gameState(g);
        if (s === "open" || s === "full" || s === "playing") upcoming.push(g);
        else if (s !== "cancelled") past.push(g);
      }
      past.sort((a, b) => b.starts_at.localeCompare(a.starts_at));
      const recent = past.slice(0, HOME_ROW);

      const rated = await myRatedCounts(userId!, recent.filter((g) => gameState(g) === "played").map((g) => g.id), failed);
      return { upcoming: upcoming.slice(0, HOME_ROW), recent, rated };
    },
  });
}

/** "Did this game happen?": how many have answered, and the member's own answer. */
export function useAnswerSummary(id: string | undefined, enabled: boolean) {
  return useQuery({
    queryKey: ["answers", id],
    enabled: !!id && enabled,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("game_answer_summary", { p_game_id: id! });
      if (error || !data?.[0]) return null;
      const r = data[0];
      return { seated: r.seated, yes: r.yes, no: r.no, mine: (r.mine ?? null) as boolean | null };
    },
  });
}

/** The ratings the member has already given in this game (they are final). */
export function useMyRatings(id: string | undefined, userId: string | undefined, enabled: boolean) {
  return useQuery({
    queryKey: ["my-ratings", id],
    enabled: !!id && !!userId && enabled,
    queryFn: async () => {
      const { data } = await supabase.from("ratings").select("ratee_id, stars, signal").eq("game_id", id!).eq("rater_id", userId!);
      return data ?? [];
    },
  });
}

/** The member's own attendance marks for the others in this game. */
export function useMyAttendanceMarks(id: string | undefined, enabled: boolean) {
  return useQuery({
    queryKey: ["marks", id],
    enabled: !!id && enabled,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("my_attendance_marks", { p_game_id: id! });
      if (error) return new Map<string, "played" | "no_show">();
      return new Map(
        (data ?? [])
          .filter((r): r is { subject_id: string; state: "played" | "no_show" } => r.state === "played" || r.state === "no_show")
          .map((r) => [r.subject_id, r.state]),
      );
    },
  });
}

/**
 * Everything the member is in, sorted by where each game is in its life, with
 * what is still theirs to do: the website's My games page (listMyGames,
 * myRatedCounts, myAnsweredGames).
 */
export function useMyGames(userId: string | undefined) {
  return useQuery({
    queryKey: ["mine", userId, "all"],
    enabled: !!userId,
    queryFn: async () => {
      const failed = new Error("We could not load your games. Pull down to try again.");
      const games = await listMyGames(userId!, failed);
      const sections = { comingUp: [] as Game[], waiting: [] as Game[], played: [] as Game[], notAhead: [] as Game[] };
      for (const g of games) {
        const s = gameState(g);
        if (s === "open" || s === "full" || s === "playing") sections.comingUp.push(g);
        else if (s === "played") sections.played.push(g);
        else if (s === "answering") sections.waiting.push(g);
        else sections.notAhead.push(g);
      }
      const newestFirst = (a: Game, b: Game) => b.starts_at.localeCompare(a.starts_at);
      sections.played.sort(newestFirst);
      sections.notAhead.sort(newestFirst);

      const rated = await myRatedCounts(userId!, sections.played.map((g) => g.id), failed);
      const toRateIds = new Set(sections.played.filter((g) => (rated.get(g.id) ?? 0) < g.players.length - 1).map((g) => g.id));

      const toConfirmIds = new Set<string>();
      const waitingIds = sections.waiting.map((g) => g.id);
      if (waitingIds.length > 0) {
        const answers = await supabase.from("game_answers").select("game_id").eq("player_id", userId!).in("game_id", waitingIds);
        if (answers.error) throw failed;
        const answered = new Set((answers.data ?? []).map((r) => r.game_id));
        for (const id of waitingIds) if (!answered.has(id)) toConfirmIds.add(id);
      }
      return { ...sections, toRate: toRateIds.size, toConfirm: toConfirmIds.size, toRateIds, toConfirmIds };
    },
  });
}
