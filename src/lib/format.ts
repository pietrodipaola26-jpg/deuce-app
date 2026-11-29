import { LEVELS } from "@/constants/levels";

/**
 * Dates, prices and levels, written the way the website writes them
 * (Deuce-repo/src/lib/format.ts). Every time is Milan time, whatever zone the
 * phone is set to: a game at 18:00 is at 18:00 at the club.
 */
const ZONE = "Europe/Rome";
const LOCALE = "en-GB";

const time = new Intl.DateTimeFormat(LOCALE, { timeZone: ZONE, hour: "2-digit", minute: "2-digit", hour12: false });
const weekday = new Intl.DateTimeFormat(LOCALE, { timeZone: ZONE, weekday: "short" });
const dayMonth = new Intl.DateTimeFormat(LOCALE, { timeZone: ZONE, day: "numeric", month: "short" });
const fullDate = new Intl.DateTimeFormat(LOCALE, { timeZone: ZONE, weekday: "long", day: "numeric", month: "long" });

/** "Thursday 4 December", as the website's shared link says it. */
export const formatFullDate = (iso: string) => fullDate.format(new Date(iso));
const dayKey = new Intl.DateTimeFormat("en-CA", { timeZone: ZONE, year: "numeric", month: "2-digit", day: "2-digit" });

/** "18:30" */
export const formatTime = (iso: string) => time.format(new Date(iso));

/** "Today", "Tomorrow", or "Thu 4 Dec", compared as calendar days in Milan. */
export function formatDay(iso: string): string {
  const day = dayKey.format(new Date(iso));
  const today = dayKey.format(new Date());
  const tomorrow = dayKey.format(new Date(Date.now() + 86_400_000));
  if (day === today) return "Today";
  if (day === tomorrow) return "Tomorrow";
  return `${weekday.format(new Date(iso))} ${dayMonth.format(new Date(iso))}`;
}

/** "just now", "5 min ago", "2 days ago", then the date. For alerts. */
export function formatAgo(iso: string): string {
  const seconds = Math.round((Date.now() - new Date(iso).getTime()) / 1000);
  if (seconds < 60) return "just now";
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} ${hours === 1 ? "hour" : "hours"} ago`;
  const days = Math.round(hours / 24);
  if (days < 7) return `${days} ${days === 1 ? "day" : "days"} ago`;
  return dayMonth.format(new Date(iso));
}

/** "€12.50 each", or "Free". What each player pays, as the host typed it (00035). */
export function formatPrice(cents: number): string {
  if (cents === 0) return "Free";
  const euros = cents / 100;
  return `€${Number.isInteger(euros) ? euros : euros.toFixed(2)} each`;
}

/** "Social", or "Improving to Club". */
export function formatLevels(min: number, max: number): string {
  const name = (v: number) => LEVELS.find((l) => l.value === v)?.name ?? String(v);
  return min === max ? name(min) : `${name(min)} to ${name(max)}`;
}

/** "Mara Vitali" */
export function playerName(p: { first_name: string | null; last_name: string | null }): string {
  return [p.first_name, p.last_name].filter(Boolean).join(" ") || "A player";
}

/** True when the game starts within `hours`, for the late withdrawal warning. */
export function startsWithin(iso: string, hours: number): boolean {
  const ms = new Date(iso).getTime() - Date.now();
  return ms > 0 && ms < hours * 3_600_000;
}

export const surfaceName: Record<string, string> = {
  clay: "Clay",
  hard: "Hard court",
  grass: "Grass",
  padel: "Padel turf",
};

/**
 * A date as Milan wall-clock "YYYY-MM-DDTHH:mm", the shape the API reads
 * startsAt in (the website's date field sends the same). Built from Milan's
 * calendar, so a phone set to another zone still posts the time it shows.
 */
export function toMilanInput(date: Date): string {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(date);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "00";
  const hour = get("hour") === "24" ? "00" : get("hour");
  return `${get("year")}-${get("month")}-${get("day")}T${hour}:${get("minute")}`;
}

/** True once the game's start time has passed. */
export function hasStarted(iso: string): boolean {
  return new Date(iso).getTime() < Date.now();
}
