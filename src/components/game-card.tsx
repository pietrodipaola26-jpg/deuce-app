import { Link } from "expo-router";
import { Pressable, StyleSheet, View } from "react-native";

import { Bars } from "@/components/level-cards";
import { StatusChip, type ChipTone } from "@/components/status-chip";
import { surfaceLabel } from "@/components/surface-mark";
import { Text } from "@/components/text";
import { colors, lift } from "@/constants/theme";
import { formatCardDay, formatPrice, formatTime, playerName } from "@/lib/format";
import type { Game } from "@/lib/games";
import { gameState } from "@/lib/lifecycle";
import { useSession } from "@/lib/session";
import { formatKm, kmFromCampus } from "@/lib/venue-facts";

/** What is still the member's to do. Takes the place of the status chip. */
export type Badge = { label: string; tone: "danger" | "warn" };

/** Where a game is in its life, in the website's words and order. The game page shows it too. */
export function statusOf(game: Game, mine: boolean): { label: string; tone: ChipTone } {
  const left = game.spots - game.taken;
  switch (gameState(game)) {
    case "cancelled":
      return { label: "Cancelled", tone: "plain" };
    case "played":
      return { label: "Played", tone: "plain" };
    case "unfilled":
      return { label: "Did not fill", tone: "plain" };
    case "answering":
      return { label: "Did it happen?", tone: "accent" };
    case "not_played":
      return { label: "Did not happen", tone: "plain" };
    case "unconfirmed":
      return { label: "Not confirmed", tone: "plain" };
    case "playing":
      return { label: "Playing now", tone: "live" };
    default:
      if (mine) return { label: "You are in", tone: "ink" };
      if (left <= 0) return { label: game.waiting > 0 ? `Full · ${game.waiting} waiting` : "Full", tone: "plain" };
      return { label: `${left} ${left === 1 ? "spot" : "spots"} left`, tone: left === 1 ? "danger" : "live" };
  }
}

/** "Tennis singles", "Padel doubles": what a game is called when its host gave it no title. */
export function gameName(game: { sport: string; spots: number; title: string | null }): string {
  if (game.title) return game.title;
  return `${game.sport === "padel" ? "Padel" : "Tennis"} ${game.spots === 2 ? "singles" : "doubles"}`;
}

/** "€12", or "Free": the card's short price. The game page says "each". */
export const shortPrice = (cents: number) => formatPrice(cents).replace(" each", "");

/** "2–4", or "3" for a single level. */
export const levelSpan = (min: number, max: number) => (min === max ? `${min}` : `${min}–${max}`);

/** Whether the member's own level in the game's sport sits inside its range. */
export function fitsLevel(game: Game, levels: { tennis_level: number | null; padel_level: number | null } | null | undefined) {
  const mine = levels ? (game.sport === "tennis" ? levels.tennis_level : levels.padel_level) : null;
  return mine !== null && mine !== undefined && mine >= game.level_min && mine <= game.level_max;
}

/**
 * THE GAME CARD: the start time large on the left, and on the right what the
 * game is, where, how far from campus, what is true of it right now, the level
 * and the price. The whole card opens the game. A game the member is in has a
 * green ring; a full one they are not in sits back.
 */
export function GameCard({ game, mine, badge, showDay = true }: { game: Game; mine: boolean; badge?: Badge; showDay?: boolean }) {
  const { profile } = useSession();
  const status = badge ?? statusOf(game, mine);
  const state = gameState(game);
  const cancelled = game.status === "cancelled";
  const open = state === "open" || state === "full";
  const full = open && game.taken >= game.spots;
  const sport = game.sport === "tennis" ? "Tennis" : "Padel";
  const fits = !mine && open && fitsLevel(game, profile);

  // Who hosts: a seated player, or an organiser who has no seat (00046).
  const organiser = game.organiser;
  const seatedHost = game.players.find((p) => p.is_host)?.profile ?? null;
  const hostName = organiser ? organiser.name : seatedHost ? playerName(seatedHost) : null;
  // An event's game whose organiser deleted its account (00049).
  const organiserGone = !organiser && Boolean(game.event_id);

  // Said on the card rather than discovered on the button.
  const myLevel = profile ? (game.sport === "tennis" ? profile.tennis_level : profile.padel_level) : undefined;
  const warning =
    mine || !open || myLevel === undefined
      ? null
      : myLevel === null
        ? `You have not set a ${sport.toLowerCase()} level yet.`
        : myLevel < game.level_min || myLevel > game.level_max
          ? `Asks for level ${levelSpan(game.level_min, game.level_max)}; your ${sport.toLowerCase()} level is ${myLevel}.`
          : null;

  const far = formatKm(kmFromCampus(game.venue));
  const meta = [
    game.venue.name,
    `${surfaceLabel(game.surface).toLowerCase()}, ${game.indoor ? "indoor" : "outdoor"}`,
    far,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <Link href={{ pathname: "/games/[id]", params: { id: game.id } }} asChild>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${sport} at ${game.venue.name}, ${formatCardDay(game.starts_at)} at ${formatTime(game.starts_at)}, ${status.label}`}
      >
        {/* The styles live on an inner View: Link passes its own style to its
            child, which would replace a style given to the Pressable. */}
        <View style={[styles.card, mine && styles.mine, (full && !mine) || cancelled ? styles.quiet : null]}>
          <View style={styles.time}>
            {/* One line too: "Tomorrow 6 Dec" broke after the 6. */}
            {showDay ? (
              <Text style={styles.day} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>
                {formatCardDay(game.starts_at)}
              </Text>
            ) : null}
            {/* One line, always: "18:00" broke into "18:0" and "0" in the 82-point column. */}
            <Text
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.8}
              style={[styles.clock, (full && !mine) || cancelled ? { color: colors.inkFaint } : null]}
            >
              {formatTime(game.starts_at)}
            </Text>
            <Text style={styles.small}>{game.minutes} min</Text>
            {full ? (
              <Text style={styles.small}>
                Full · {game.taken} of {game.spots}
              </Text>
            ) : (
              <Text style={styles.small}>
                {game.taken} of {game.spots} in
              </Text>
            )}
          </View>

          <View style={styles.body}>
            <Text style={[styles.title, cancelled && { color: colors.inkSoft }]} numberOfLines={2}>
              {gameName(game)}
            </Text>
            <Text style={styles.meta}>{meta}</Text>
            <Text style={styles.meta}>
              {organiserGone ? "Organiser deleted" : hostName ? `${hostName} ${organiser ? "organising" : "hosting"}` : sport}
              {game.event?.visibility === "members" ? " · members only" : ""}
              {!game.venue.is_active ? " · court withdrawn" : !game.venue.is_verified ? " · court added by a player" : ""}
            </Text>

            <View style={styles.tags}>
              <StatusChip label={status.label} tone={status.tone} />
              {fits ? <StatusChip label="Fits your level" tone="live" /> : null}
              {open ? (
                <StatusChip label={game.court_booked ? "Court booked" : "Court not booked"} tone={game.court_booked ? "accent" : "plain"} />
              ) : null}
            </View>
            {warning ? <Text style={styles.warning}>{warning}</Text> : null}

            <View style={styles.row}>
              <View style={styles.level}>
                <Bars level={0} range={[game.level_min, game.level_max]} />
                <Text style={styles.levelText}>{levelSpan(game.level_min, game.level_max)}</Text>
              </View>
              <Text style={[styles.price, game.price_cents === 0 && { color: colors.courtText }]}>{shortPrice(game.price_cents)}</Text>
            </View>
          </View>
        </View>
      </Pressable>
    </Link>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: "row", gap: 14, backgroundColor: colors.surface, borderRadius: 24, padding: 16, ...lift },
  mine: { borderWidth: 2, borderColor: colors.court, padding: 14 },
  quiet: { backgroundColor: colors.line, shadowOpacity: 0 },
  time: { width: 92, paddingRight: 12, borderRightWidth: 1, borderRightColor: colors.line, gap: 4 },
  day: { fontSize: 12, fontWeight: "700", color: colors.inkSoft },
  clock: { fontFamily: "display", fontSize: 28, lineHeight: 30, fontWeight: "800", letterSpacing: -1.4, color: colors.ink, fontVariant: ["tabular-nums"] },
  small: { fontSize: 12, lineHeight: 16, fontWeight: "600", color: colors.inkFaint },
  body: { flex: 1, minWidth: 0 },
  title: { fontFamily: "display", fontSize: 17, lineHeight: 21, fontWeight: "800", letterSpacing: -0.3, color: colors.ink },
  meta: { fontSize: 13, lineHeight: 18, fontWeight: "500", color: colors.inkFaint, marginTop: 3 },
  tags: { flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 10 },
  warning: { fontSize: 12, lineHeight: 17, color: colors.warn, marginTop: 8 },
  row: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 12 },
  level: { flexDirection: "row", alignItems: "center", gap: 8 },
  levelText: { fontSize: 13, fontWeight: "700", color: colors.ink },
  price: { fontFamily: "display", fontSize: 17, fontWeight: "800", letterSpacing: -0.5, color: colors.ink },
});
