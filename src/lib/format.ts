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

/** "4 Dec" */
export const formatDayMonth = (iso: string) => dayMonth.format(new Date(iso));

/** "Today", "Tomorrow", or the weekday, with the date: "Thu 4 Dec". */
export function formatCardDay(iso: string): string {
  const day = formatDay(iso);
  return day === "Today" || day === "Tomorrow" ? `${day} ${formatDayMonth(iso)}` : day;
}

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
  hard: "Hard",
  grass: "Grass",
  padel: "Turf",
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

/** The time of day a game starts in Milan: before noon, before five, or after. */
export type TimeOfDay = "morning" | "afternoon" | "evening";

export function timeOfDay(iso: string): TimeOfDay {
  const hour = Number(formatTime(iso).slice(0, 2)) % 24;
  return hour < 12 ? "morning" : hour < 17 ? "afternoon" : "evening";
}

/** The next `count` days in Milan, today first: the feed's day filter. */
export function upcomingDays(count: number): { key: string; label: string }[] {
  const dayNumber = new Intl.DateTimeFormat(LOCALE, { timeZone: ZONE, day: "numeric" });
  const now = Date.now();
  const out: { key: string; label: string }[] = [];
  const seen = new Set<string>();
  // Stepping by 24 hours can land on the same Milan date twice around a clock
  // change, so step by half days and keep each date once.
  for (let h = 0; out.length < count && h < (count + 2) * 24; h += 12) {
    const at = new Date(now + h * 3_600_000);
    const key = dayKey.format(at);
    if (seen.has(key)) continue;
    seen.add(key);
    const i = out.length;
    out.push({ key, label: i === 0 ? "Today" : i === 1 ? "Tomorrow" : `${weekday.format(at)} ${dayNumber.format(at)}` });
  }
  return out;
}

/** How far ahead of UTC Milan is at a given instant, in milliseconds. */
function zoneOffsetMs(at: Date): number {
  const [date, clock] = toMilanInput(at).split("T") as [string, string];
  const asIfUtc = Date.parse(`${date}T${clock}:00Z`);
  return asIfUtc - Math.floor(at.getTime() / 60_000) * 60_000;
}

/** Midnight in Milan at the start of "YYYY-MM-DD". */
function milanMidnight(day: string): Date {
  const asUtc = Date.parse(`${day}T00:00:00Z`);
  const offset = zoneOffsetMs(new Date(asUtc));
  const corrected = new Date(asUtc - offset);
  // The offset can differ either side of a clock change; one re-check settles it.
  const settled = zoneOffsetMs(corrected);
  return settled === offset ? corrected : new Date(asUtc - settled);
}

/** One Milan calendar day as the two instants it runs between. */
export function milanDayRange(day: string): { from: Date; to: Date } {
  const next = new Date(Date.parse(`${day}T00:00:00Z`) + 86_400_000).toISOString().slice(0, 10);
  return { from: milanMidnight(day), to: milanMidnight(next) };
}
