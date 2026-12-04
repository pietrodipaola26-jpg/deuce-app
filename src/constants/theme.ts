/**
 * Deuce's colours in the app: the "Floodlight" look (chalk ground, night cards,
 * acid green for the one thing that matters, clay for what is urgent or live).
 *
 * The app's look is its own and no longer copies the website's colours: change
 * them here, not to match globals.css. The fonts stay the website's.
 */
export const colors = {
  /** The ground every screen sits on: chalk. */
  paper: "#f4f5ef",
  /** Cards, lists and fields. */
  surface: "#ffffff",
  /** Night: the spotlight card, the tab bar, the selected chip. */
  band: "#0b1e17",
  onBand: "#ffffff",
  onBandSoft: "#a8c3b5",
  /** Raised pieces on a night card, and the lines between them. */
  bandRaised: "#14291f",
  bandLine: "#2a3d35",
  ink: "#0b1e17",
  inkSoft: "#3f4f47",
  inkFaint: "#56675e",
  /** Lines you are meant to see: an outlined button, an unselected chip. */
  edge: "#c9d0c3",
  /** Hairlines between rows and around cards. */
  line: "#eef1ea",
  /** A field's or a chip's border. */
  rule: "#dce1d6",
  /** Grey washes: a quiet tag, a segmented control's track. */
  chip: "#e9ece5",
  /** Acid green: the main button and the one highlight a screen has. */
  court: "#d8f651",
  courtDeep: "#c9ea36",
  courtWash: "#e6f3c2",
  courtText: "#3b5c0c",
  /** Clay: live, urgent, a few spots left, unread. */
  clay: "#ff5b2e",
  warn: "#7a5200",
  warnWash: "#fff1d6",
  danger: "#a8360f",
  dangerWash: "#ffe2d6",
  /** Icons on night that are not selected. */
  muted: "#8fa79a",
} as const;

/** The soft shadow under a card, instead of an outline. */
export const lift = {
  shadowColor: "#0b1e17",
  shadowOpacity: 0.1,
  shadowRadius: 18,
  shadowOffset: { width: 0, height: 8 },
} as const;
