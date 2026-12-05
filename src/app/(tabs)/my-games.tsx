import { router } from "expo-router";
import { useMemo, useState } from "react";
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, StyleSheet, View } from "react-native";
import { SymbolView } from "expo-symbols";

import { gameName, statusOf } from "@/components/game-card";
import { StatusChip, type ChipTone } from "@/components/status-chip";
import { Text } from "@/components/text";
import { Button, Segmented, text } from "@/components/ui";
import { colors, lift } from "@/constants/theme";
import { formatCardDay, formatDay, formatTime } from "@/lib/format";
import { useMyGames, type Game } from "@/lib/games";
import { gameState } from "@/lib/lifecycle";
import { usePlayer } from "@/lib/players";
import { useScreenRefresh } from "@/lib/refresh";
import { useSession } from "@/lib/session";

type Tab = "coming" | "past" | "hosting";

const dayKey = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Rome", year: "numeric", month: "2-digit", day: "2-digit" });
const weekday = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Rome", weekday: "short" });

/**
 * MY GAMES, the website's page: everything the member is in. Coming up runs as
 * a timeline, day by day; Past is sorted by where each game is in its life,
 * with what is still theirs to do marked; Hosting is the games they posted.
 * Their own record sits at the foot.
 */
export default function MyGames() {
  const { profile } = useSession();
  const mine = useMyGames(profile?.id);
  const me = usePlayer(profile?.id);
  const pull = useScreenRefresh(mine.refetch);
  const [tab, setTab] = useState<Tab>("coming");
  const d = mine.data;
  const userId = profile?.id;

  const hosting = useMemo(() => (d?.comingUp ?? []).filter((g) => g.host_id === userId), [d, userId]);
  const stats = me.data?.stats;

  return (
    <ScrollView
      style={styles.page}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl {...pull} tintColor={colors.inkFaint} />}
    >
      <Segmented<Tab>
        options={[
          { value: "coming", label: "Coming up" },
          { value: "past", label: "Past" },
          { value: "hosting", label: "Hosting" },
        ]}
        value={tab}
        onChange={setTab}
      />

      {d && d.toConfirm > 0 ? (
        <Pressable accessibilityRole="button" onPress={() => setTab("past")} style={styles.notice}>
          <Text style={styles.noticeText}>
            {d.toConfirm === 1
              ? "One of your games is asking whether it happened."
              : `${d.toConfirm} of your games are asking whether they happened.`}{" "}
            Ratings open once half the players say yes.
          </Text>
        </Pressable>
      ) : null}
      {d && d.toRate > 0 ? (
        <Pressable accessibilityRole="button" onPress={() => setTab("past")} style={styles.notice}>
          <Text style={styles.noticeText}>
            You have {d.toRate} played {d.toRate === 1 ? "game" : "games"} to rate. Ten seconds each, and it is the whole
            reason the next person can trust this.
          </Text>
        </Pressable>
      ) : null}

      {!d ? (
        mine.isError ? (
          <Text style={[text.body, { marginTop: 24 }]}>{mine.error.message}</Text>
        ) : (
          <ActivityIndicator style={{ marginTop: 40 }} color={colors.inkFaint} />
        )
      ) : tab === "coming" ? (
        d.comingUp.length === 0 ? (
          <Empty
            title="Nothing in the diary."
            body="Join something this week. The week you play twice is the week Deuce starts working."
          />
        ) : (
          <Timeline games={d.comingUp} userId={userId} />
        )
      ) : tab === "hosting" ? (
        hosting.length === 0 ? (
          <Empty
            title="You are not hosting anything."
            body="The person who posts picks the court, the time and the level."
            hosting
          />
        ) : (
          <Timeline games={hosting} userId={userId} />
        )
      ) : (
        <Past
          sections={[
            {
              title: "Waiting on a result",
              lead: "Over, and the players are being asked whether it happened. Ratings open once half of them say yes; answers close three days after the game.",
              games: d.waiting,
            },
            { title: "Played", lead: "Open one to rate the people you played, and to read the thread back.", games: d.played },
            { title: "Did not go ahead", lead: null, games: d.notAhead },
          ]}
          toRate={d.toRateIds}
          toConfirm={d.toConfirmIds}
        />
      )}

      {stats ? (
        <View style={styles.record}>
          <Stat value={String(stats.games_played ?? 0)} label="played" />
          <Stat value={stats.reliability == null ? "New" : `${stats.reliability}%`} label="turned up" />
          <Stat value={String(stats.games_hosted ?? 0)} label="hosted" />
        </View>
      ) : null}
    </ScrollView>
  );
}

/** Upcoming games, day by day, on a line with a dot for each day; the soonest on night. */
function Timeline({ games, userId }: { games: Game[]; userId: string | undefined }) {
  const days: { key: string; label: string; games: Game[] }[] = [];
  for (const g of games) {
    const key = dayKey.format(new Date(g.starts_at));
    const last = days[days.length - 1];
    if (last?.key === key) last.games.push(g);
    else days.push({ key, label: formatDay(g.starts_at), games: [g] });
  }
  return (
    <View style={styles.timeline}>
      <View style={styles.line} />
      {days.map((day, i) => (
        <View key={day.key} style={{ marginBottom: 8 }}>
          <View style={[styles.dot, i === 0 && { backgroundColor: colors.court }]} />
          <Text style={styles.day}>{day.label}</Text>
          {day.games.map((g, j) => (
            <UpcomingRow key={g.id} game={g} night={i === 0 && j === 0} hosting={g.host_id === userId} />
          ))}
        </View>
      ))}
    </View>
  );
}

/** "in 40 min", "in 3 h", or nothing past a day away. */
function soon(iso: string): string | null {
  const minutes = Math.round((new Date(iso).getTime() - Date.now()) / 60000);
  if (minutes <= 0 || minutes >= 24 * 60) return null;
  return minutes < 60 ? `in ${minutes} min` : `in ${Math.round(minutes / 60)} h`;
}

function UpcomingRow({ game: g, night, hosting }: { game: Game; night: boolean; hosting: boolean }) {
  const playing = gameState(g) === "playing";
  const when = soon(g.starts_at);
  const tag: { label: string; tone: ChipTone } | null = playing
    ? { label: "Playing now", tone: "live" }
    : hosting
      ? { label: "Hosting", tone: "plain" }
      : g.status === "full"
        ? { label: "Full", tone: "accent" }
        : null;
  // One element for VoiceOver, read like a game card on the feed: "Tennis at
  // <club>, <day> at <time>, You are in" (the journeys look for it too).
  const sport = g.sport === "padel" ? "Padel" : "Tennis";
  const said = playing ? "Playing now" : hosting ? "Hosting, You are in" : "You are in";
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={`${sport} at ${g.venue.name}, ${formatCardDay(g.starts_at)} at ${formatTime(g.starts_at)}, ${said}`}
      onPress={() => router.push({ pathname: "/games/[id]", params: { id: g.id } })}
      style={({ pressed }) => [styles.row, night && styles.rowNight, pressed && { opacity: 0.85 }]}
    >
      <Text style={[styles.time, night && { color: colors.court }]}>{formatTime(g.starts_at)}</Text>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text style={[styles.name, night && { color: colors.onBand }]} numberOfLines={1}>
          {gameName(g)}
        </Text>
        <Text style={[text.small, { marginTop: 2 }, night && { color: colors.onBandSoft }]} numberOfLines={1}>
          {g.venue.name} · {g.taken} of {g.spots}
        </Text>
      </View>
      {night && when && !playing ? (
        <Text style={styles.soon}>{when}</Text>
      ) : tag ? (
        <StatusChip label={tag.label} tone={tag.tone} />
      ) : null}
    </Pressable>
  );
}

function Past({
  sections,
  toRate,
  toConfirm,
}: {
  sections: { title: string; lead: string | null; games: Game[] }[];
  toRate: Set<string>;
  toConfirm: Set<string>;
}) {
  const shown = sections.filter((s) => s.games.length > 0);
  if (shown.length === 0) {
    return <Empty title="Nothing played yet." body="Games you were in show up here once they are over, to rate the people you played." />;
  }
  return (
    <>
      {shown.map((s) => (
        <View key={s.title}>
          <Text style={styles.h2} accessibilityRole="header">
            {s.title}
          </Text>
          {s.lead ? <Text style={[text.small, { marginBottom: 12 }]}>{s.lead}</Text> : <View style={{ height: 4 }} />}
          {s.games.map((g) => (
            <PastRow key={g.id} game={g} rate={toRate.has(g.id)} confirm={toConfirm.has(g.id)} />
          ))}
        </View>
      ))}
    </>
  );
}

function PastRow({ game: g, rate, confirm }: { game: Game; rate: boolean; confirm: boolean }) {
  const s = gameState(g);
  const todo = rate || confirm;
  const others = g.players.length - 1;
  return (
    <Pressable
      accessibilityRole="link"
      onPress={() => router.push({ pathname: "/games/[id]", params: { id: g.id } })}
      style={({ pressed }) => [styles.row, todo ? styles.rowTodo : styles.rowDone, pressed && { opacity: 0.85 }]}
    >
      <Text style={[styles.time, { color: colors.muted }]}>{weekday.format(new Date(g.starts_at))}</Text>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text style={[styles.name, !todo && { color: colors.inkSoft }]} numberOfLines={1}>
          {gameName(g)}
        </Text>
        <Text style={[text.small, { marginTop: 2 }]} numberOfLines={1}>
          {s === "played"
            ? rate
              ? `${formatDay(g.starts_at)} · with ${others} ${others === 1 ? "player" : "players"}`
              : `${formatDay(g.starts_at)} · rated, thanks`
            : `${formatDay(g.starts_at)} · ${statusOf(g, true).label}`}
        </Text>
      </View>
      {confirm ? (
        <StatusChip label="Did it happen?" tone="danger" />
      ) : rate ? (
        <StatusChip label="Rate players" tone="danger" />
      ) : s === "played" ? (
        <SymbolView name="checkmark" size={18} weight="bold" tintColor={colors.courtText} />
      ) : null}
    </Pressable>
  );
}

function Empty({ title, body, hosting }: { title: string; body: string; hosting?: boolean }) {
  return (
    <View style={styles.empty}>
      <Text style={styles.emptyTitle}>{title}</Text>
      <Text style={[text.body, { textAlign: "center" }]}>{body}</Text>
      <View style={{ alignSelf: "stretch", gap: 4 }}>
        {/* On Hosting the first thing to offer is posting. */}
        {hosting ? (
          <>
            <Button label="Post a game" onPress={() => router.push("/games/new")} />
            <Button variant="quiet" label="Find a game" onPress={() => router.navigate("/games")} />
          </>
        ) : (
          <>
            <Button label="Find a game" onPress={() => router.navigate("/games")} />
            <Button variant="quiet" label="Post one" onPress={() => router.push("/games/new")} />
          </>
        )}
      </View>
    </View>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <View style={{ flex: 1, alignItems: "center" }}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={text.small}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.paper },
  content: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 120 },
  notice: { marginTop: 12, backgroundColor: colors.courtWash, borderRadius: 18, paddingHorizontal: 16, paddingVertical: 12 },
  noticeText: { fontSize: 14, lineHeight: 20, fontWeight: "600", color: colors.courtText },
  timeline: { marginTop: 22, paddingLeft: 30 },
  line: { position: "absolute", left: 8, top: 6, bottom: 26, width: 2, backgroundColor: colors.rule },
  dot: {
    position: "absolute",
    left: -29,
    top: 1,
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: colors.paper,
    borderWidth: 3,
    borderColor: colors.ink,
  },
  day: { fontSize: 13, fontWeight: "800", letterSpacing: 0.8, textTransform: "uppercase", color: colors.inkFaint, marginBottom: 8 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    backgroundColor: colors.surface,
    borderRadius: 22,
    paddingHorizontal: 16,
    paddingVertical: 14,
    marginBottom: 12,
    ...lift,
  },
  rowNight: { backgroundColor: colors.band },
  rowTodo: { borderWidth: 2, borderColor: colors.dangerWash },
  rowDone: { backgroundColor: colors.line, shadowOpacity: 0 },
  time: { width: 70, fontFamily: "display", fontSize: 24, fontWeight: "800", letterSpacing: -1.1, color: colors.ink },
  name: { fontFamily: "display", fontSize: 16, fontWeight: "800", letterSpacing: -0.3, color: colors.ink },
  soon: {
    fontSize: 12,
    fontWeight: "700",
    color: colors.ink,
    backgroundColor: colors.clay,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
    overflow: "hidden",
  },
  h2: { marginTop: 24, marginBottom: 6, fontFamily: "display", fontSize: 22, fontWeight: "800", letterSpacing: -0.8, color: colors.ink },
  record: { flexDirection: "row", marginTop: 18, backgroundColor: colors.surface, borderRadius: 22, paddingVertical: 16, ...lift },
  statValue: { fontFamily: "display", fontSize: 26, fontWeight: "800", letterSpacing: -1, color: colors.ink },
  empty: { alignItems: "center", gap: 8, marginTop: 28, paddingHorizontal: 8 },
  emptyTitle: { fontFamily: "display", fontSize: 20, fontWeight: "800", color: colors.ink },
});
