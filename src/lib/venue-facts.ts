/**
 * HOW FAR A CLUB IS, AND WHAT ROOF IT HAS, copied from the website
 * (Deuce-repo/src/lib/game/distance.ts and roof.ts). Change those first.
 */

/** Edificio Sarfatti, via Roberto Sarfatti 25. The middle of the campus. */
const CAMPUS = { lat: 45.448915, lon: 9.189394 };
const EARTH_KM = 6371;
const rad = (deg: number) => (deg * Math.PI) / 180;

/** Kilometres from campus as the crow flies, or null without coordinates. */
export function kmFromCampus(v: { lat: number | null; lon: number | null }): number | null {
  if (v.lat === null || v.lon === null) return null;
  const dLat = rad(v.lat - CAMPUS.lat);
  const dLon = rad(v.lon - CAMPUS.lon);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(rad(CAMPUS.lat)) * Math.cos(rad(v.lat)) * Math.sin(dLon / 2) ** 2;
  return EARTH_KM * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

/** One decimal place up to ten kilometres, none beyond it. */
export function formatKm(km: number | null): string | null {
  if (km === null) return null;
  return km < 10 ? `${km.toFixed(1)} km` : `${Math.round(km)} km`;
}

/** Where a walk stops being one: the club list's two groups. */
export const NEAR_KM = 3;

export type VenueRoof = { has_indoor: boolean; has_outdoor: boolean; covered_in_winter: boolean };

/** October to April, when a club that domes its outdoor courts has them covered. */
const COVERED_MONTHS = new Set([1, 2, 3, 4, 10, 11, 12]);

/** Whether a Milan wall-clock time ("2026-11-17T18:00") falls in the covered season. */
export function isCoveredSeason(localValue: string): boolean {
  return localValue.length >= 7 && COVERED_MONTHS.has(Number(localValue.slice(5, 7)));
}

/** What the database will set (00035): indoor or not, from the club and the day. */
export function defaultRoof(venue: VenueRoof, localValue: string): boolean {
  if (!venue.has_outdoor) return true;
  if (isCoveredSeason(localValue)) return venue.has_indoor || venue.covered_in_winter;
  return false;
}

export function roofSummary(venue: VenueRoof): string {
  const both = venue.has_indoor && venue.has_outdoor;
  if (both) return venue.covered_in_winter ? "indoor and outdoor courts, the outdoor ones domed in winter" : "indoor and outdoor courts";
  if (venue.has_indoor) return "indoor courts";
  return venue.covered_in_winter ? "outdoor courts, domed from October to April" : "outdoor courts";
}

/**
 * ABOUT HOW LONG THE WALK IS, from the distance as the crow flies: streets add
 * about a third, and people walk about 5 km an hour. An estimate, said as one
 * ("about 17 min"), and only for clubs within walking range; beyond it the
 * distance is the honest answer.
 */
export function walkMinutes(km: number | null): number | null {
  if (km === null || km > NEAR_KM) return null;
  return Math.max(1, Math.round(((km * 1.3) / 5) * 60));
}

/** "about 17 min on foot", or "4.2 km" beyond a walk, or null without coordinates. */
export function howFar(venue: { lat: number | null; lon: number | null }): string | null {
  const km = kmFromCampus(venue);
  const walk = walkMinutes(km);
  return walk !== null ? `about ${walk} min on foot` : formatKm(km);
}

/** When to leave campus to walk there with a few minutes to spare: "17:40". */
export function leaveBy(startsAt: string, walk: number): string {
  const spare = Math.ceil((walk + 3) / 5) * 5;
  return new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Rome", hour: "2-digit", minute: "2-digit", hour12: false }).format(
    new Date(new Date(startsAt).getTime() - spare * 60_000),
  );
}
