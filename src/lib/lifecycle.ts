/**
 * Where a game is in its life, copied from the website
 * (Deuce-repo/src/lib/game/lifecycle.ts), which mirrors the database rule.
 * Change the website's first, then this.
 */
export type GameState =
  | "open"
  | "full"
  | "playing"
  | "unfilled"
  | "answering"
  | "played"
  | "not_played"
  | "unconfirmed"
  | "cancelled";

type Facts = {
  status: "open" | "full" | "cancelled";
  starts_at: string;
  minutes: number;
  filled_at: string | null;
  completed_at: string | null;
  not_played_at: string | null;
};

const HOUR = 3_600_000;
export const ANSWER_HOURS = 72;

const endOf = (g: Facts) => new Date(g.starts_at).getTime() + g.minutes * 60_000;

export function gameState(g: Facts, now = Date.now()): GameState {
  if (g.status === "cancelled") return "cancelled";
  const start = new Date(g.starts_at).getTime();
  const end = endOf(g);
  if (now < start) return g.status === "full" ? "full" : "open";
  if (now <= end) return "playing";
  if (!g.filled_at) return "unfilled";
  if (g.completed_at) return "played";
  if (g.not_played_at) return "not_played";
  return now < end + ANSWER_HOURS * HOUR ? "answering" : "unconfirmed";
}

/** When "Did this game happen?" stops being asked. */
export const answersCloseAt = (g: Facts) => new Date(endOf(g) + ANSWER_HOURS * HOUR);

/** Attendance opens when the game ends and closes a week later (00020). */
export function canMarkAttendance(g: Facts, now = Date.now()): boolean {
  const end = endOf(g);
  return g.status !== "cancelled" && now > end && now < end + 7 * 24 * HOUR;
}
