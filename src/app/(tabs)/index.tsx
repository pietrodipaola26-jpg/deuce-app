import { Link, router, Tabs } from "expo-router";
import { useCallback, useMemo, type ReactNode } from "react";
import { ActivityIndicator, Linking, Pressable, RefreshControl, ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Circle, Path } from "react-native-svg";
import { SymbolView } from "expo-symbols";

import { Avatar } from "@/components/avatar";
import { GameCard, fitsLevel, gameName, levelSpan, shortPrice, type Badge } from "@/components/game-card";
import { OrganisationRow } from "@/components/org-pieces";
import { StatusChip } from "@/components/status-chip";
import { surfaceLabel } from "@/components/surface-mark";
import { Text } from "@/components/text";
import { text } from "@/components/ui";
import { colors, lift } from "@/constants/theme";
import { useAlerts } from "@/lib/alerts";
import { formatAgo, formatCardDay, formatDay, formatFullDate, formatTime, upcomingDays } from "@/lib/format";
import { useFeed, useHomeGames, type Game } from "@/lib/games";
import { gameState } from "@/lib/lifecycle";
import { useOrganisations } from "@/lib/organisations";
import { useScreenRefresh } from "@/lib/refresh";
import { useSession } from "@/lib/session";
import { formatKm, howFar, kmFromCampus, leaveBy, walkMinutes } from "@/lib/venue-facts";

const ORGANISATIONS = 3;
const PICKS = 6;
const dayKey = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Rome", year: "numeric", month: "2-digit", day: "2-digit" });
const weekday = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Rome", weekday: "short" });

/**
 * HOME, the member's day at a glance, top to bottom:
 *
 *   1. Next up: the next game they are in, large, with when to leave campus
 *      to walk there, and the thread one tap away.
 *   2. Post a game, or find one.
 *   3. Picks: open games at their level they are not in yet.
 *   4. Their week, with a dot on each day they play.
 *   5. Past games that still need something from them: "did it happen?",
 *      then the ratings (the website's Home row, as badges).
 *   6. The latest alert, then their memberships.
 */
export default function Home() {
  const insets = useSafeAreaInsets();
  const { profile } = useSession();
  const games = useHomeGames(profile?.id);
  const alerts = useAlerts(profile?.id);
  const organisations = useOrganisations(profile?.id);
  const levels = profile ? { tennis: profile.tennis_level, padel: profile.padel_level } : undefined;
  const open = useFeed(profile?.community_id, { openOnly: true, fitsMe: levels });

  const { refetch: refetchGames } = games;
  const { refetch: refetchAlerts } = alerts;
  const { refetch: refetchOrganisations } = organisations;
  const { refetch: refetchOpen } = open;
  const pull = useScreenRefresh(
    useCallback(
      () => Promise.all([refetchGames(), refetchAlerts(), refetchOrganisations(), refetchOpen()]),
      [refetchGames, refetchAlerts, refetchOrganisations, refetchOpen],
    ),
  );

  const upcoming = games.data?.upcoming ?? [];
  const next = upcoming[0];
  const picks = useMemo(
    () => (open.data ?? []).filter((g) => !g.players.some((p) => p.player_id === profile?.id) && fitsLevel(g, profile)).slice(0, PICKS),
    [open.data, profile],
  );

  function badgeFor(g: Game): Badge | undefined {
    const state = gameState(g);
    if (state === "answering") return { label: "Pending playing confirmation", tone: "danger" };
    if (state === "played" && (games.data?.rated.get(g.id) ?? 0) < g.players.length - 1) {
      return { label: "Pending rating", tone: "warn" };
    }
    return undefined;
  }
  const waitingOnMe = (games.data?.recent ?? []).filter((g) => badgeFor(g));
  const unread = alerts.data?.filter((a) => !a.read_at).length ?? 0;
  const latest = alerts.data?.[0];

  return (
    <ScrollView
      style={styles.page}
      contentContainerStyle={[styles.content, { paddingTop: insets.top + 10 }]}
      refreshControl={<RefreshControl {...pull} tintColor={colors.inkFaint} />}
    >
      <Tabs.Screen options={{ headerShown: false }} />

      <View style={styles.top}>
        <View style={{ flex: 1 }}>
          <Text style={text.eyebrow}>{formatFullDate(new Date().toISOString())}</Text>
          <Text style={styles.hello} accessibilityRole="header">
            {profile?.first_name ? `Hello, ${profile.first_name}.` : "Hello."}
          </Text>
        </View>
        {profile ? (
          <Pressable accessibilityRole="button" accessibilityLabel="Me" onPress={() => router.navigate("/settings")}>
            <Avatar person={profile} size={46} />
          </Pressable>
        ) : null}
      </View>

      {!games.data ? <Waiting error={games.error} /> : next ? <NextUp game={next} userId={profile?.id} /> : <NothingYet />}

      <View style={styles.tiles}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Post a game"
          onPress={() => router.push("/games/new")}
          style={({ pressed }) => [styles.tile, styles.tileLime, pressed && { opacity: 0.85 }]}
        >
          <SymbolView name="plus.circle.fill" size={30} tintColor={colors.ink} />
          <Text style={styles.tileText}>Post{"\n"}a game</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Find a game${open.data ? `, ${open.data.length} open at your level` : ""}`}
          onPress={() => router.navigate("/games")}
          style={({ pressed }) => [styles.tile, styles.tileWhite, pressed && { opacity: 0.85 }]}
        >
          <SymbolView name="magnifyingglass" size={26} weight="semibold" tintColor={colors.ink} />
          {open.data ? (
            <View style={styles.tileTag}>
              <StatusChip label={`${open.data.length} open`} tone="live" />
            </View>
          ) : null}
          <Text style={styles.tileText}>Find{"\n"}a game</Text>
        </Pressable>
      </View>

      {picks.length > 0 ? (
        <>
          <Heading title="Picks for you" more="See all" onMore={() => router.navigate("/games")} />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.bleed} contentContainerStyle={styles.picks}>
            {picks.map((g) => (
              <Pick key={g.id} game={g} />
            ))}
          </ScrollView>
        </>
      ) : null}

      <Week games={upcoming} />

      {waitingOnMe.length > 0 ? (
        <>
          <Heading title="Waiting on you" more="My games" onMore={() => router.navigate("/my-games")} />
          <View style={{ gap: 12 }}>
            {waitingOnMe.map((g) => (
              <GameCard key={g.id} game={g} mine badge={badgeFor(g)} />
            ))}
          </View>
        </>
      ) : null}

      {latest ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${latest.body}, ${formatAgo(latest.created_at)}. All alerts`}
          onPress={() => router.navigate("/alerts")}
          style={({ pressed }) => [styles.card, styles.alert, pressed && { opacity: 0.85 }]}
        >
          <View style={styles.alertIcon}>
            <SymbolView name="bell.fill" size={18} tintColor={colors.courtText} />
          </View>
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text style={styles.alertText} numberOfLines={2}>
              {latest.body}
            </Text>
            <Text style={text.small}>
              {formatAgo(latest.created_at)}
              {unread > 1 ? ` · ${unread - 1} more unread` : ""}
            </Text>
          </View>
          {!latest.read_at ? <View style={styles.dot} /> : null}
        </Pressable>
      ) : null}

      <View style={[styles.card, { marginTop: 14 }]}>
        <View style={styles.cardHead}>
          <Text style={styles.h3} accessibilityRole="header">
            Memberships
          </Text>
          <Pressable accessibilityRole="link" hitSlop={10} onPress={() => router.push("/organisations")}>
            <Text style={styles.more}>All organisations</Text>
          </Pressable>
        </View>
        {!organisations.data ? (
          <Waiting error={organisations.error} />
        ) : organisations.data.length === 0 ? (
          <Text style={text.small}>
            No organisations yet. When associations and clubs join Deuce, you can ask to become a member here.
          </Text>
        ) : (
          organisations.data.slice(0, ORGANISATIONS).map((o, i) => <OrganisationRow key={o.id} organisation={o} first={i === 0} />)
        )}
      </View>
    </ScrollView>
  );
}

/** "in 2 h 10 min", "in 25 min", or the day when it is further off. */
function until(iso: string): string {
  const minutes = Math.round((new Date(iso).getTime() - Date.now()) / 60_000);
  if (minutes <= 0) return "Playing now";
  if (minutes < 60) return `in ${minutes} min`;
  if (minutes < 24 * 60) {
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    return m ? `in ${h} h ${m} min` : `in ${h} h`;
  }
  return formatCardDay(iso);
}

/** The next game the member is in, on a night card: big time, the walk, the thread. */
function NextUp({ game, userId }: { game: Game; userId: string | undefined }) {
  const walk = walkMinutes(kmFromCampus(game.venue));
  const far = howFar(game.venue);
  const others = game.players.filter((p) => p.player_id !== userId).map((p) => p.profile);
  const who =
    others.length === 0
      ? "Just you so far"
      : others.length === 1
        ? `You and ${others[0].first_name ?? "one other"}`
        : `You and ${others.length} others`;
  const directions = () =>
    Linking.openURL(
      `https://maps.apple.com/?daddr=${encodeURIComponent(`${game.venue.name}, ${game.venue.address ?? game.venue.area}`)}&dirflg=w`,
    );

  return (
    <View style={styles.night}>
      <Svg width={260} height={260} viewBox="0 0 260 260" style={styles.nightLines} pointerEvents="none">
        <Path d="M40 0V260M220 0V260M40 130H260" stroke={colors.bandRaised} strokeWidth={2} fill="none" />
        <Circle cx={220} cy={130} r={60} stroke={colors.bandRaised} strokeWidth={2} fill="none" />
      </Svg>
      <Link href={{ pathname: "/games/[id]", params: { id: game.id } }} asChild>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Next up: ${gameName(game)}, ${formatDay(game.starts_at)} at ${formatTime(game.starts_at)}, ${game.venue.name}`}
        >
          <View style={styles.nightHead}>
            <Text style={[text.eyebrow, { color: colors.onBandSoft }]}>Next up · {formatDay(game.starts_at).toLowerCase()}</Text>
            <View style={styles.until}>
              <Text style={styles.untilText}>{until(game.starts_at)}</Text>
            </View>
          </View>
          <Text style={styles.bigTime}>{formatTime(game.starts_at)}</Text>
          <Text style={styles.nightTitle}>{gameName(game)}</Text>
          <Text style={styles.nightMeta}>
            {game.venue.name} · {surfaceLabel(game.surface).toLowerCase()}, {game.indoor ? "indoor" : "outdoor"} · {game.minutes} min
          </Text>
        </Pressable>
      </Link>

      {far ? (
        <View style={styles.walk}>
          <SymbolView name={walk !== null ? "figure.walk" : "mappin.and.ellipse"} size={18} tintColor={colors.court} />
          <Text style={styles.walkText}>
            {walk !== null ? (
              <>
                Leave campus by <Text style={{ color: colors.court }}>{leaveBy(game.starts_at, walk)}</Text> · {far}
              </>
            ) : (
              `${far} from campus`
            )}
          </Text>
        </View>
      ) : null}

      <View style={styles.people}>
        <View style={styles.faces}>
          {game.players.slice(0, 4).map((p, i) => (
            <View key={p.player_id} style={[styles.face, i > 0 && { marginLeft: -10 }]}>
              <Avatar person={p.profile} size={32} />
            </View>
          ))}
          <Text style={styles.who}>{who}</Text>
        </View>
        <StatusChip label={game.court_booked ? "Court booked" : "Court not booked"} tone={game.court_booked ? "accent" : "plain"} />
      </View>

      <View style={styles.nightButtons}>
        <Link href={{ pathname: "/games/[id]/thread", params: { id: game.id } }} asChild>
          <Pressable accessibilityRole="button" style={({ pressed }) => [styles.nightButton, styles.nightPrimary, pressed && { opacity: 0.85 }]}>
            <Text style={styles.nightPrimaryText}>Message</Text>
          </Pressable>
        </Link>
        <Pressable
          accessibilityRole="button"
          onPress={directions}
          style={({ pressed }) => [styles.nightButton, styles.nightGhost, pressed && { opacity: 0.85 }]}
        >
          <Text style={styles.nightGhostText}>Directions</Text>
        </Pressable>
      </View>
    </View>
  );
}

/** The night card with nothing on it yet. */
function NothingYet() {
  return (
    <View style={styles.night}>
      <Text style={[text.eyebrow, { color: colors.onBandSoft }]}>Next up</Text>
      <Text style={[styles.nightTitle, { fontSize: 26, lineHeight: 29, marginTop: 12 }]}>Nothing in the diary yet.</Text>
      <Text style={[styles.nightMeta, { marginTop: 8 }]}>Join a game at your level, or post your own and pick the court and the time.</Text>
      <View style={styles.nightButtons}>
        <Pressable
          accessibilityRole="button"
          onPress={() => router.navigate("/games")}
          style={({ pressed }) => [styles.nightButton, styles.nightPrimary, pressed && { opacity: 0.85 }]}
        >
          <Text style={styles.nightPrimaryText}>Find a game</Text>
        </Pressable>
      </View>
    </View>
  );
}

/** A small card in the picks row. */
function Pick({ game }: { game: Game }) {
  const left = game.spots - game.taken;
  const far = formatKm(kmFromCampus(game.venue));
  return (
    <Link href={{ pathname: "/games/[id]", params: { id: game.id } }} asChild>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${gameName(game)}, ${formatCardDay(game.starts_at)} at ${formatTime(game.starts_at)}, level ${levelSpan(game.level_min, game.level_max)}, ${shortPrice(game.price_cents)}, ${left} ${left === 1 ? "spot" : "spots"} left`}
      >
        <View style={styles.pick}>
          <View style={styles.pickHead}>
            <Text style={[text.small, { fontWeight: "700", color: colors.ink }]}>{formatCardDay(game.starts_at)}</Text>
            <StatusChip label="Fits your level" tone="live" />
          </View>
          <Text style={styles.pickTime}>{formatTime(game.starts_at)}</Text>
          <Text style={styles.pickTitle} numberOfLines={1}>
            {gameName(game)}
          </Text>
          <Text style={text.small} numberOfLines={1}>
            {game.sport === "padel" ? "Padel" : "Tennis"} · Level {levelSpan(game.level_min, game.level_max)} · {shortPrice(game.price_cents)}
          </Text>
          <View style={styles.pickTags}>
            <StatusChip label={`${left} ${left === 1 ? "spot" : "spots"} left`} tone={left === 1 ? "danger" : "plain"} />
            {far ? <StatusChip label={far} tone="plain" /> : null}
          </View>
        </View>
      </Pressable>
    </Link>
  );
}

/** The next seven days, with a dot on each one the member plays. */
function Week({ games }: { games: Game[] }) {
  const days = upcomingDays(7);
  const playing = new Map<string, number>();
  for (const g of games) {
    const k = dayKey.format(new Date(g.starts_at));
    playing.set(k, (playing.get(k) ?? 0) + 1);
  }
  const inWeek = days.reduce((n, d) => n + (playing.get(d.key) ?? 0), 0);
  return (
    <View style={[styles.card, { marginTop: 22 }]}>
      <View style={styles.cardHead}>
        <Text style={styles.h3} accessibilityRole="header">
          Your week
        </Text>
        <Pressable accessibilityRole="link" hitSlop={10} onPress={() => router.navigate("/my-games")}>
          <Text style={styles.more}>My games</Text>
        </Pressable>
      </View>
      <View style={styles.week} accessible accessibilityLabel={inWeek === 0 ? "No games in the next seven days" : `${inWeek} ${inWeek === 1 ? "game" : "games"} in the next seven days`}>
        {days.map((d, i) => {
          const today = i === 0;
          const n = playing.get(d.key) ?? 0;
          return (
            <View key={d.key} style={[styles.weekDay, today && styles.weekToday]}>
              <Text style={[styles.weekName, today && { color: colors.onBandSoft }]}>{weekday.format(new Date(`${d.key}T12:00:00Z`))}</Text>
              <Text style={[styles.weekNumber, today && { color: colors.court }]}>{Number(d.key.slice(8))}</Text>
              <View style={[styles.weekDot, n > 0 && { backgroundColor: today ? colors.court : colors.ink }]} />
            </View>
          );
        })}
      </View>
      <Text style={[text.small, { marginTop: 10 }]}>
        {inWeek === 0
          ? "Nothing booked this week yet."
          : `${inWeek} ${inWeek === 1 ? "game" : "games"} in the next seven days.`}
      </Text>
    </View>
  );
}

function Heading({ title, more, onMore }: { title: string; more: string; onMore: () => void }) {
  return (
    <View style={styles.heading}>
      <Text style={styles.h2} accessibilityRole="header">
        {title}
      </Text>
      <Pressable accessibilityRole="link" accessibilityLabel={`${title}: ${more}`} hitSlop={12} onPress={onMore}>
        <Text style={styles.more}>{more}</Text>
      </Pressable>
    </View>
  );
}

function Waiting({ error }: { error: Error | null }): ReactNode {
  return error ? (
    <Text style={[text.body, { marginTop: 12 }]}>{error.message}</Text>
  ) : (
    <ActivityIndicator style={{ marginTop: 12 }} color={colors.inkFaint} />
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.paper },
  content: { paddingHorizontal: 20, paddingBottom: 130 },
  top: { flexDirection: "row", alignItems: "center", gap: 12, marginBottom: 18 },
  hello: { fontFamily: "display", fontSize: 26, fontWeight: "800", letterSpacing: -1, color: colors.ink, marginTop: 4 },

  night: { backgroundColor: colors.band, borderRadius: 28, padding: 22, overflow: "hidden" },
  nightLines: { position: "absolute", right: -40, top: -20 },
  nightHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  until: { backgroundColor: colors.clay, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 },
  untilText: { fontSize: 12, fontWeight: "700", color: colors.ink },
  bigTime: { fontFamily: "display", fontSize: 76, lineHeight: 72, fontWeight: "800", letterSpacing: -4, color: colors.court, marginTop: 16, fontVariant: ["tabular-nums"] },
  nightTitle: { fontFamily: "display", fontSize: 20, lineHeight: 24, fontWeight: "800", letterSpacing: -0.6, color: colors.onBand, marginTop: 8 },
  nightMeta: { fontSize: 14, lineHeight: 20, fontWeight: "500", color: colors.onBandSoft, marginTop: 3 },
  walk: { flexDirection: "row", alignItems: "center", gap: 10, marginTop: 16, paddingVertical: 11, paddingHorizontal: 13, borderRadius: 16, backgroundColor: colors.bandRaised },
  walkText: { flex: 1, fontSize: 14, fontWeight: "600", color: "#e5eee8" },
  people: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10, marginTop: 16 },
  faces: { flexDirection: "row", alignItems: "center", flex: 1, minWidth: 0 },
  face: { borderRadius: 18, borderWidth: 2, borderColor: colors.band },
  who: { fontSize: 13, fontWeight: "600", color: colors.onBandSoft, marginLeft: 10, flexShrink: 1 },
  nightButtons: { flexDirection: "row", gap: 10, marginTop: 18 },
  nightButton: { flex: 1, height: 48, borderRadius: 999, alignItems: "center", justifyContent: "center" },
  nightPrimary: { backgroundColor: colors.court },
  nightPrimaryText: { fontSize: 15, fontWeight: "700", color: colors.ink },
  nightGhost: { borderWidth: 1.5, borderColor: "#2f4a3e" },
  nightGhostText: { fontSize: 15, fontWeight: "700", color: colors.onBand },

  tiles: { flexDirection: "row", gap: 10, marginTop: 12 },
  tile: { flex: 1, height: 112, borderRadius: 24, padding: 16, justifyContent: "space-between" },
  tileLime: { backgroundColor: colors.court },
  tileWhite: { backgroundColor: colors.surface, ...lift },
  tileTag: { position: "absolute", right: 14, top: 16 },
  tileText: { fontFamily: "display", fontSize: 18, lineHeight: 19, fontWeight: "800", letterSpacing: -0.5, color: colors.ink },

  heading: { flexDirection: "row", justifyContent: "space-between", alignItems: "baseline", marginTop: 28, marginBottom: 12 },
  h2: { fontFamily: "display", fontSize: 22, fontWeight: "800", letterSpacing: -0.7, color: colors.ink },
  h3: { fontFamily: "display", fontSize: 17, fontWeight: "700", letterSpacing: -0.3, color: colors.ink },
  more: { fontSize: 14, fontWeight: "700", color: colors.courtText },
  bleed: { marginHorizontal: -20 },
  picks: { paddingHorizontal: 20, paddingBottom: 14, gap: 12 },
  pick: { width: 222, backgroundColor: colors.surface, borderRadius: 24, padding: 16, ...lift },
  pickHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  pickTime: { fontFamily: "display", fontSize: 40, lineHeight: 42, fontWeight: "800", letterSpacing: -2, color: colors.ink, marginTop: 10 },
  pickTitle: { fontFamily: "display", fontSize: 16, fontWeight: "800", letterSpacing: -0.3, color: colors.ink, marginTop: 6 },
  pickTags: { flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 12 },

  card: { backgroundColor: colors.surface, borderRadius: 24, padding: 16, ...lift },
  cardHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 10 },
  week: { flexDirection: "row", gap: 2 },
  weekDay: { flex: 1, alignItems: "center", gap: 4, paddingTop: 10, paddingBottom: 8, borderRadius: 16 },
  weekToday: { backgroundColor: colors.band },
  weekName: { fontSize: 12, fontWeight: "600", color: colors.inkFaint },
  weekNumber: { fontFamily: "display", fontSize: 18, fontWeight: "800", letterSpacing: -0.5, color: colors.ink },
  weekDot: { width: 6, height: 6, borderRadius: 3 },

  alert: { flexDirection: "row", alignItems: "center", gap: 12, marginTop: 22, paddingVertical: 14 },
  alertIcon: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.courtWash, alignItems: "center", justifyContent: "center" },
  alertText: { fontSize: 15, lineHeight: 20, fontWeight: "700", color: colors.ink },
  dot: { width: 9, height: 9, borderRadius: 5, backgroundColor: colors.clay },
});
