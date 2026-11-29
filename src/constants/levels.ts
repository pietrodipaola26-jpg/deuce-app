/**
 * The level scale, copied from the website (Deuce-repo/src/lib/game/level.ts).
 * Each level is something a player can recognise about their own game; the
 * number is only the shorthand. Change the website's first, then this.
 */
export type Level = { value: number; name: string; tell: string };

export const LEVELS: Level[] = [
  { value: 1, name: "Beginner", tell: "You have barely held a racquet. You want someone patient." },
  { value: 2, name: "Improving", tell: "You can rally a few balls back and you are here to improve." },
  { value: 3, name: "Social", tell: "You keep a rally going, you serve in, and you play for the fun of it." },
  { value: 4, name: "Club", tell: "You have played properly. You have a reliable serve and a side you prefer." },
  { value: 5, name: "Competitive", tell: "You have played matches that counted, and you want a real one." },
];

export const SPORTS = [
  { id: "tennis", label: "Tennis" },
  { id: "padel", label: "Padel" },
] as const;

export type SportId = (typeof SPORTS)[number]["id"];
