import { Link } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { colors } from "@/constants/theme";
import { formatDay, formatLevels, formatPrice, formatTime, hasStarted } from "@/lib/format";
import type { Game } from "@/lib/games";
import { gameState } from "@/lib/lifecycle";

/** Where a game stands, or what is still the member's to do. Replaces "You’re in". */
export type Badge = { label: string; tone: "danger" | "warn" | "plain" };

/**
 * A game in the feed: everything somebody needs to decide, on one card.
 * Time, sport, club, level in words, price each, and how many places are left.
 */
export function GameCard({ game, mine, badge }: { game: Game; mine: boolean; badge?: Badge }) {
  const left = game.spots - game.taken;
  const cancelled = game.status === "cancelled";
  const playing = gameState(game) === "playing";
  const over = !cancelled && !playing && hasStarted(game.starts_at);
  const full = !cancelled && !over && !playing && (game.status === "full" || left <= 0);
  const big = cancelled ? "Off" : playing ? "Now" : over ? "Done" : full ? "Full" : String(left);
  const small = cancelled
    ? "cancelled"
    : playing
    ? "playing"
    : over
      ? game.completed_at
        ? "played"
        : "finished"
      : full
      ? mine
        ? "you're in"
        : game.waiting > 0
          ? `${game.waiting} waiting`
          : "waitlist"
      : left === 1
        ? "place"
        : "places";

  return (
    <Link href={{ pathname: "/games/[id]", params: { id: game.id } }} asChild>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${game.sport} at ${game.venue.name}, ${formatDay(game.starts_at)} at ${formatTime(game.starts_at)}${badge ? `, ${badge.label}` : ""}`}
      >
        {/* The styles live on an inner View: Link passes its own style to its
            child, which would replace a style given to the Pressable. */}
        <View style={styles.card}>
        {badge ? (
          <Text style={[styles.badge, badgeTones[badge.tone]]}>{badge.label}</Text>
        ) : null}
        <View style={styles.main}>
        <View style={styles.when}>
          <Text style={styles.time}>{formatTime(game.starts_at)}</Text>
          <Text style={styles.day}>{formatDay(game.starts_at)}</Text>
        </View>
        <View style={styles.body}>
          <View style={styles.row}>
            <Text style={styles.sport}>{game.sport === "padel" ? "Padel" : "Tennis"}</Text>
            {mine && !badge ? <Text style={styles.mine}>You’re in</Text> : null}
          </View>
          <Text style={styles.venue} numberOfLines={1}>
            {game.title || game.venue.name}
          </Text>
          <Text style={styles.meta} numberOfLines={2}>
            {formatLevels(game.level_min, game.level_max)} · {formatPrice(game.price_cents)} · {game.minutes} min
          </Text>
        </View>
        <View style={[styles.places, full || cancelled || over || playing ? styles.placesFull : null]}>
          <Text style={[styles.placesNumber, full || cancelled || over || playing ? styles.placesTextFull : null]}>{big}</Text>
          <Text style={[styles.placesLabel, full || cancelled || over || playing ? styles.placesTextFull : null]}>{small}</Text>
        </View>
        </View>
        </View>
      </Pressable>
    </Link>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: 10,
    backgroundColor: colors.surface,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: "#e3e9e4",
    padding: 14,
  },
  main: { flexDirection: "row", alignItems: "center", gap: 14 },
  badge: { alignSelf: "flex-start", fontSize: 12, fontWeight: "700", borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3, overflow: "hidden" },
  when: { width: 72, alignItems: "flex-start" },
  time: { fontSize: 20, fontWeight: "700", color: colors.ink, fontVariant: ["tabular-nums"] },
  day: { fontSize: 13, color: colors.inkFaint },
  body: { flex: 1, gap: 2 },
  row: { flexDirection: "row", alignItems: "center", gap: 8 },
  sport: { fontSize: 13, fontWeight: "700", letterSpacing: 0.4, color: colors.courtText, textTransform: "uppercase" },
  mine: {
    fontSize: 12,
    fontWeight: "700",
    color: colors.ink,
    backgroundColor: colors.court,
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 2,
    overflow: "hidden",
  },
  venue: { fontSize: 17, fontWeight: "600", color: colors.ink },
  meta: { fontSize: 14, color: colors.inkSoft },
  places: {
    minWidth: 58,
    alignItems: "center",
    borderRadius: 14,
    backgroundColor: colors.courtWash,
    paddingVertical: 8,
    paddingHorizontal: 6,
  },
  placesFull: { backgroundColor: "#eef1ee" },
  placesNumber: { fontSize: 20, fontWeight: "800", color: colors.ink, fontVariant: ["tabular-nums"] },
  placesLabel: { fontSize: 11, color: colors.inkSoft },
  placesTextFull: { color: colors.inkFaint },
});

const badgeTones = StyleSheet.create({
  danger: { color: colors.danger, backgroundColor: colors.dangerWash },
  warn: { color: colors.warn, backgroundColor: colors.warnWash },
  plain: { color: colors.inkSoft, backgroundColor: "#eef1ee" },
});
