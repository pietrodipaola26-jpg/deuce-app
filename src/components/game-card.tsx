import { Link } from "expo-router";
import { Pressable, StyleSheet, View } from "react-native";

import { Avatar, AvatarStack } from "@/components/avatar";
import { IndoorIcon, PinIcon, SportIcon, SunIcon } from "@/components/icons";
import { LevelMeter } from "@/components/level-meter";
import { StatusChip, type ChipTone } from "@/components/status-chip";
import { SurfaceMark } from "@/components/surface-mark";
import { Text } from "@/components/text";
import { colors } from "@/constants/theme";
import { formatCardDay, formatPrice, formatTime, playerName } from "@/lib/format";
import type { Game } from "@/lib/games";
import { gameState } from "@/lib/lifecycle";
import { useSession } from "@/lib/session";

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
      if (mine) return { label: "You are in", tone: "accent" };
      if (left <= 0) return { label: game.waiting > 0 ? `Full · ${game.waiting} waiting` : "Full", tone: "plain" };
      return { label: `${left} ${left === 1 ? "spot" : "spots"} left`, tone: "live" };
  }
}

/**
 * THE GAME CARD, the website's (components/game/game-card.tsx): sport and
 * surface, when, where and how to get there, the level, the price, the host and
 * who is going. The whole card opens the game.
 */
export function GameCard({ game, mine, badge }: { game: Game; mine: boolean; badge?: Badge }) {
  const { profile } = useSession();
  const status = badge ?? statusOf(game, mine);
  const cancelled = game.status === "cancelled";
  // Who hosts: a seated player, or an organiser who has no seat (00046).
  const organiser = game.organiser;
  const seatedHost = game.players.find((p) => p.is_host)?.profile ?? null;
  const host = organiser
    ? { first_name: organiser.name, last_name: null, tint: organiser.tint ?? 0, label: organiser.acronym }
    : seatedHost;
  // An event's game whose organiser deleted its account (00049).
  const organiserGone = !organiser && Boolean(game.event_id);
  const sport = game.sport === "tennis" ? "Tennis" : "Padel";

  // Said on the card rather than discovered on the button.
  const myLevel = profile ? (game.sport === "tennis" ? profile.tennis_level : profile.padel_level) : undefined;
  const warning =
    mine || cancelled || myLevel === undefined
      ? null
      : myLevel === null
        ? `You have not set a ${sport.toLowerCase()} level yet, so you cannot join this one.`
        : myLevel < game.level_min || myLevel > game.level_max
          ? `This game asks for level ${game.level_min}${game.level_max !== game.level_min ? ` to ${game.level_max}` : ""}, and your ${sport.toLowerCase()} level is ${myLevel}.`
          : null;

  return (
    <Link href={{ pathname: "/games/[id]", params: { id: game.id } }} asChild>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${sport} at ${game.venue.name}, ${formatCardDay(game.starts_at)} at ${formatTime(game.starts_at)}, ${status.label}`}
      >
        {/* The styles live on an inner View: Link passes its own style to its
            child, which would replace a style given to the Pressable. */}
        <View style={[styles.card, cancelled && { opacity: 0.7 }]}>
          <View style={styles.top}>
            <View style={styles.fact}>
              <SportIcon sport={game.sport} size={17} color={colors.inkSoft} />
              <Text style={styles.sport}>{sport}</Text>
            </View>
            <SurfaceMark surface={game.surface} />
            <View style={styles.fact}>
              {game.indoor ? <IndoorIcon size={16} color={colors.inkSoft} /> : <SunIcon size={16} color={colors.inkSoft} />}
              <Text style={styles.soft}>{game.indoor ? "Indoor" : "Outdoor"}</Text>
            </View>
            <View style={styles.status}>
              <StatusChip label={status.label} tone={status.tone} />
            </View>
          </View>

          <View style={styles.body}>
            {game.title ? <Text style={styles.title}>{game.title}</Text> : null}
            <View style={styles.when}>
              <Text style={styles.time}>{formatTime(game.starts_at)}</Text>
              <Text style={styles.soft}>
                <Text style={styles.day}>{formatCardDay(game.starts_at)}</Text>
                <Text style={styles.faint}> · {game.minutes} min</Text>
              </Text>
            </View>
            <StatusChip
              label={game.court_booked ? "Court's Booked" : "Court's Not Booked"}
              tone={game.court_booked ? "accent" : "plain"}
            />

            <View style={{ gap: 4 }}>
              <Text style={styles.venue}>
                {game.venue.name}
                {!game.venue.is_active ? (
                  <Text style={styles.withdrawn}>  withdrawn</Text>
                ) : !game.venue.is_verified ? (
                  <Text style={styles.added}>  added by a player</Text>
                ) : null}
              </Text>
              <View style={styles.pin}>
                <PinIcon size={15} color={colors.inkFaint} />
                <Text style={[styles.soft, { flex: 1 }]}>
                  {game.venue.area}
                  {game.venue.travel ? <Text style={styles.faint}> · {game.venue.travel}</Text> : null}
                </Text>
              </View>
            </View>

            <View style={styles.level}>
              <LevelMeter min={game.level_min} max={game.level_max} />
              <Text style={styles.price}>{formatPrice(game.price_cents)}</Text>
            </View>

            {organiserGone ? (
              <Text style={styles.faint}>Organiser deleted</Text>
            ) : host ? (
              <View style={styles.host}>
                <Avatar person={host} size={30} />
                <Text style={[styles.soft, { flex: 1 }]}>
                  <Text style={styles.day}>{organiser ? organiser.name : playerName(host)}</Text>
                  <Text style={styles.faint}>
                    {organiser ? " organising" : " hosting"}
                    {game.event?.visibility === "members" ? " · members only" : ""}
                  </Text>
                  {game.note ? `\n“${game.note}”` : ""}
                </Text>
              </View>
            ) : null}

            {game.provides.length > 0 ? (
              <Text style={styles.small}>
                {organiser ? "Organiser brings" : "Host brings"}: {game.provides.join(", ").toLowerCase()}
              </Text>
            ) : null}
            {warning ? <Text style={styles.warning}>{warning}</Text> : null}

            <View style={styles.going}>
              <AvatarStack people={game.players.map((p) => p.profile)} spots={game.spots} />
              <Text style={styles.count}>
                {game.taken}/{game.spots}
              </Text>
            </View>
          </View>
        </View>
      </Pressable>
    </Link>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.surface, borderRadius: 18, borderWidth: 1, borderColor: colors.line, overflow: "hidden" },
  top: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", columnGap: 12, rowGap: 8, paddingHorizontal: 16, paddingVertical: 11, borderBottomWidth: 1, borderBottomColor: colors.line },
  status: { marginLeft: "auto" },
  fact: { flexDirection: "row", alignItems: "center", gap: 6 },
  sport: { fontSize: 14, fontWeight: "500", color: colors.ink },
  body: { padding: 16, gap: 12 },
  title: { fontFamily: "display", fontSize: 19, fontWeight: "600", color: colors.ink },
  when: { flexDirection: "row", alignItems: "baseline", gap: 12 },
  time: { fontFamily: "display", fontSize: 28, fontWeight: "500", color: colors.ink, fontVariant: ["tabular-nums"] },
  day: { fontWeight: "500", color: colors.ink },
  soft: { fontSize: 14, lineHeight: 20, color: colors.inkSoft },
  faint: { color: colors.inkFaint },
  venue: { fontFamily: "display", fontSize: 17, fontWeight: "500", color: colors.ink },
  withdrawn: { fontFamily: "Figtree_400Regular", fontSize: 12, color: colors.warn },
  added: { fontFamily: "Figtree_400Regular", fontSize: 12, color: colors.inkFaint },
  pin: { flexDirection: "row", alignItems: "flex-start", gap: 6 },
  level: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 10, backgroundColor: colors.paper, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10 },
  price: { fontFamily: "display", fontSize: 14, fontWeight: "500", color: colors.ink },
  host: { flexDirection: "row", gap: 10 },
  small: { fontSize: 12, color: colors.inkFaint },
  warning: { fontSize: 12, lineHeight: 18, color: colors.warn },
  going: { flexDirection: "row", alignItems: "center", gap: 10, borderTopWidth: 1, borderTopColor: colors.line, paddingTop: 14 },
  count: { fontFamily: "display", fontSize: 12, fontWeight: "500", color: colors.inkFaint },
});
