import { Link } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { colors } from "@/constants/theme";
import { formatDay, formatLevels, formatPrice, formatTime, hasStarted } from "@/lib/format";
import type { Game } from "@/lib/games";

/**
 * A game in the feed: everything somebody needs to decide, on one card.
 * Time, sport, club, level in words, price each, and how many places are left.
 */
export function GameCard({ game, mine }: { game: Game; mine: boolean }) {
  const left = game.spots - game.taken;
  const cancelled = game.status === "cancelled";
  const over = !cancelled && hasStarted(game.starts_at);
  const full = !cancelled && !over && (game.status === "full" || left <= 0);
  const big = cancelled ? "Off" : over ? "Done" : full ? "Full" : String(left);
  const small = cancelled
    ? "cancelled"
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
        accessibilityLabel={`${game.sport} at ${game.venue.name}, ${formatDay(game.starts_at)} at ${formatTime(game.starts_at)}`}
      >
        {/* The styles live on an inner View: Link passes its own style to its
            child, which would replace a style given to the Pressable. */}
        <View style={styles.card}>
        <View style={styles.when}>
          <Text style={styles.time}>{formatTime(game.starts_at)}</Text>
          <Text style={styles.day}>{formatDay(game.starts_at)}</Text>
        </View>
        <View style={styles.body}>
          <View style={styles.row}>
            <Text style={styles.sport}>{game.sport === "padel" ? "Padel" : "Tennis"}</Text>
            {mine ? <Text style={styles.mine}>You’re in</Text> : null}
          </View>
          <Text style={styles.venue} numberOfLines={1}>
            {game.title || game.venue.name}
          </Text>
          <Text style={styles.meta} numberOfLines={1}>
            {formatLevels(game.level_min, game.level_max)} · {formatPrice(game.price_cents)} · {game.minutes} min
          </Text>
        </View>
        <View style={[styles.places, full || cancelled || over ? styles.placesFull : null]}>
          <Text style={[styles.placesNumber, full || cancelled || over ? styles.placesTextFull : null]}>{big}</Text>
          <Text style={[styles.placesLabel, full || cancelled || over ? styles.placesTextFull : null]}>{small}</Text>
        </View>
        </View>
      </Pressable>
    </Link>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    backgroundColor: colors.surface,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: "#e3e9e4",
    padding: 14,
  },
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
