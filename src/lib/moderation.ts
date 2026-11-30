import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { api } from "@/lib/api";
import { supabase } from "@/lib/supabase";

/**
 * THE MODERATOR'S SIDE (M2), read as the website reads it
 * (Deuce-repo/src/lib/data/moderation.ts and numbers.ts) and changed only
 * through /api/mobile/moderator (M1). The database limits every read to
 * moderators: a non-moderator gets an empty queue and no numbers, whatever the
 * app shows.
 */
const REPORT_SELECT = `id, reason, detail, status, outcome, resolution_note, created_at, resolved_at,
  reporter:profiles!reports_reporter_id_fkey ( id, first_name, last_name, tint ),
  subject:profiles!reports_subject_id_fkey ( id, first_name, last_name, tint, banned_at ),
  game:games ( id, sport, starts_at, minutes, venue:venues ( name, area ) )` as const;

const reportQuery = () =>
  supabase.from("reports").select(REPORT_SELECT).order("status", { ascending: true }).order("created_at", { ascending: false }).limit(200);

export type Report = NonNullable<Awaited<ReturnType<typeof reportQuery>>["data"]>[number];
export type SubjectStats = { games_played: number | null; reliability: number | null; reports: number | null };

export function useReports(enabled: boolean) {
  return useQuery({
    queryKey: ["moderation", "reports"],
    enabled,
    queryFn: async () => {
      const { data, error } = await reportQuery();
      if (error) throw new Error("We could not load the reports.");
      const reports = data ?? [];
      // The subject's record travels with each report, as on the website.
      const ids = [...new Set(reports.map((r) => r.subject?.id).filter((v): v is string => !!v))];
      const stats = new Map<string, SubjectStats>();
      if (ids.length > 0) {
        const { data: rows } = await supabase.from("player_stats").select("player_id, games_played, reliability, reports").in("player_id", ids);
        for (const r of rows ?? []) if (r.player_id) stats.set(r.player_id, r);
      }
      return { reports, stats };
    },
  });
}

export function useFeedback(enabled: boolean) {
  return useQuery({
    queryKey: ["moderation", "feedback"],
    enabled,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("feedback")
        .select("id, page, body, created_at, read_at, author:profiles!feedback_author_id_fkey ( id, first_name, last_name )")
        .order("created_at", { ascending: false })
        .limit(100);
      if (error) throw new Error("We could not load the feedback.");
      return data ?? [];
    },
  });
}

/** How many reports are open, for the row in Me. */
export function useOpenReportCount(enabled: boolean) {
  return useQuery({
    queryKey: ["moderation", "openCount"],
    enabled,
    refetchInterval: 120_000,
    queryFn: async () => {
      const { count } = await supabase.from("reports").select("id", { count: "exact", head: true }).eq("status", "open");
      return count ?? 0;
    },
  });
}

export type Metric = { metric: string; all_time: number; this_week: number | null; last_week: number | null };

/** The numbers page: four reads, every one refused to anybody but a moderator. */
export function useNumbers(enabled: boolean) {
  return useQuery({
    queryKey: ["moderation", "numbers"],
    enabled,
    queryFn: async () => {
      const [n, hosts, courts, errors, funnel, pairings] = await Promise.all([
        supabase.rpc("deuce_numbers"),
        supabase.rpc("deuce_hosts"),
        supabase.rpc("deuce_courts"),
        supabase.rpc("deuce_errors"),
        supabase.rpc("deuce_funnel", { p_weeks: 8 }),
        supabase.rpc("deuce_new_pairings", { p_weeks: 8 }),
      ]);
      const failed = [n, hosts, courts, errors, funnel, pairings].find((r) => r.error);
      if (failed) throw new Error("We could not read the numbers.");
      return {
        metrics: new Map<string, Metric>((n.data ?? []).map((m: Metric) => [m.metric, m])),
        hosts: hosts.data ?? [],
        courts: courts.data ?? [],
        errors: errors.data ?? [],
        funnel: funnel.data ?? [],
        pairings: pairings.data ?? [],
      };
    },
  });
}

/** Every moderator action, then everything read again: the queue, games, profiles, threads. */
export function useModeratorAction() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (call: { method: "POST" | "DELETE"; path: string; body?: unknown }) =>
      api<{ ok: boolean; message?: string }>(call.method, `/moderator${call.path}`, call.body),
    onSuccess: () => client.invalidateQueries(),
  });
}
