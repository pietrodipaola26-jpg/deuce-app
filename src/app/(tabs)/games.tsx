import { router } from "expo-router";
import { useMemo, useState } from "react";
import { ActivityIndicator, FlatList, Pressable, RefreshControl, ScrollView, StyleSheet, View } from "react-native";
import { SymbolView } from "expo-symbols";

import { Text } from "@/components/text";
import { GameCard } from "@/components/game-card";
import { Button, Chip, Segmented, text } from "@/components/ui";
import { LEVELS } from "@/constants/levels";
import { colors } from "@/constants/theme";
import { upcomingDays, type TimeOfDay } from "@/lib/format";
import { useFeed, type FeedFilters } from "@/lib/games";
import { useScreenRefresh } from "@/lib/refresh";
import { useSession } from "@/lib/session";

/** Milan time: before noon, noon to five, five onwards. See timeOfDay(). */
const TIMES: { id: TimeOfDay; label: string }[] = [
  { id: "morning", label: "Morning" },
  { id: "afternoon", label: "Afternoon" },
  { id: "evening", label: "Evening" },
];

type Sport = "both" | "tennis" | "padel";

type Choice = {
  sport: Sport;
  /** "fit" is the member's own levels, "any" every level, a number that level. */
  level: "fit" | "any" | number;
  day?: string;
  time?: TimeOfDay;
  openOnly: boolean;
  courtBooked: boolean;
};

/** As the website opens: games I fit, with a place left. */
const DEFAULTS: Choice = { sport: "both", level: "fit", openOnly: true, courtBooked: false };

const dayKey = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Rome", year: "numeric", month: "2-digit", day: "2-digit" });
const weekday = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Rome", weekday: "short" });
/** "Fri", from "2026-12-05": midday, so no clock change moves it to another date. */
const weekdayOf = (key: string) => weekday.format(new Date(`${key}T12:00:00Z`));

/**
 * THE FEED: upcoming games at Bocconi, soonest first, with the website's
 * filters (sport, level, day, time, availability) and one of its own (court
 * booked). The week runs across the top with how many games each day holds.
 *
 * It starts with the games the member could actually join, at their own level
 * in each sport, and one tap shows every level. Pull down to read again.
 */
export default function Feed() {
  const { profile } = useSession();
  const [choice, setChoice] = useState<Choice>(DEFAULTS);
  const set = (changes: Partial<Choice>) => setChoice((c) => ({ ...c, ...changes }));
  const days = upcomingDays(7);
  // A day that has passed since it was chosen falls back to every day.
  const day = days.some((d) => d.key === choice.day) ? choice.day : undefined;

  const week: FeedFilters = useMemo(
    () => ({
      sport: choice.sport === "both" ? undefined : choice.sport,
      time: choice.time,
      level: typeof choice.level === "number" ? choice.level : undefined,
      openOnly: choice.openOnly,
      fitsMe:
        choice.level === "fit" && profile ? { tennis: profile.tennis_level, padel: profile.padel_level } : undefined,
    }),
    [choice, profile],
  );
  const filters: FeedFilters = useMemo(() => ({ ...week, day }), [week, day]);

  // The week, for the count under each day; the list, for the day chosen.
  const overview = useFeed(profile?.community_id, week);
  const feed = useFeed(profile?.community_id, filters);
  const userId = profile?.id;
  const pull = useScreenRefresh(feed.refetch);

  const games = useMemo(
    () => (feed.data ?? []).filter((g) => !choice.courtBooked || g.court_booked),
    [feed.data, choice.courtBooked],
  );
  const perDay = useMemo(() => {
    const counts = new Map<string, number>();
    for (const g of overview.data ?? []) {
      if (choice.courtBooked && !g.court_booked) continue;
      const k = dayKey.format(new Date(g.starts_at));
      counts.set(k, (counts.get(k) ?? 0) + 1);
    }
    return counts;
  }, [overview.data, choice.courtBooked]);

  /** "Tennis 4 · Padel 2", or just the one they play. */
  const myLevels = [
    profile?.tennis_level != null ? `tennis ${profile.tennis_level}` : null,
    profile?.padel_level != null ? `padel ${profile.padel_level}` : null,
  ]
    .filter(Boolean)
    .join(", ");

  const anyFilter =
    choice.sport !== "both" || !!day || !!choice.time || choice.level !== "fit" || !choice.openOnly || choice.courtBooked;
  const count = feed.data ? games.length : undefined;

  return (
    <View style={styles.page}>
      <FlatList
        data={games}
        keyExtractor={(g) => g.id}
        contentContainerStyle={styles.list}
        ItemSeparatorComponent={() => <View style={{ height: 12 }} />}
        refreshControl={<RefreshControl {...pull} tintColor={colors.inkFaint} />}
        ListHeaderComponent={
          <View style={styles.filters}>
            <View style={styles.topRow}>
              <View style={{ flex: 1 }}>
                <Segmented<Sport>
                  options={[
                    { value: "both", label: "Both" },
                    { value: "tennis", label: "Tennis" },
                    { value: "padel", label: "Padel" },
                  ]}
                  value={choice.sport}
                  onChange={(sport) => set({ sport })}
                />
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Post a game"
                onPress={() => router.push("/games/new")}
                hitSlop={6}
                style={({ pressed }) => [styles.post, pressed && { opacity: 0.8 }]}
              >
                <SymbolView name="plus" size={22} weight="bold" tintColor={colors.ink} />
              </Pressable>
            </View>

            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.bleed} contentContainerStyle={styles.days}>
              <Day label="All" number="7" note="days" on={!day} onPress={() => set({ day: undefined })} />
              {days.map((d, i) => {
                const n = perDay.get(d.key) ?? 0;
                return (
                  <Day
                    key={d.key}
                    label={i === 0 ? "Today" : weekdayOf(d.key)}
                    number={String(Number(d.key.slice(8)))}
                    note={overview.data ? (n === 0 ? "none yet" : `${n} ${n === 1 ? "game" : "games"}`) : " "}
                    empty={!!overview.data && n === 0}
                    on={day === d.key}
                    onPress={() => set({ day: d.key })}
                  />
                );
              })}
            </ScrollView>

            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.bleed} contentContainerStyle={styles.chips}>
              <Chip
                label="Fits my level"
                selected={choice.level === "fit"}
                onPress={() => set({ level: choice.level === "fit" ? "any" : "fit" })}
              />
              <Chip label="Spots left" selected={choice.openOnly} onPress={() => set({ openOnly: !choice.openOnly })} />
              <Chip label="Court booked" selected={choice.courtBooked} onPress={() => set({ courtBooked: !choice.courtBooked })} />
              {TIMES.map((t) => (
                <Chip
                  key={t.id}
                  label={t.label}
                  selected={choice.time === t.id}
                  onPress={() => set({ time: choice.time === t.id ? undefined : t.id })}
                />
              ))}
            </ScrollView>

            {choice.level !== "fit" ? (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.bleed} contentContainerStyle={styles.chips}>
                <Chip label="Any level" selected={choice.level === "any"} onPress={() => set({ level: "any" })} />
                {LEVELS.map((l) => (
                  <Chip
                    key={l.value}
                    label={`${l.value} ${l.name}`}
                    selected={choice.level === l.value}
                    onPress={() => set({ level: l.value })}
                  />
                ))}
              </ScrollView>
            ) : null}

            <View style={styles.summary}>
              <Text style={[text.small, { flex: 1 }]}>
                {count === undefined ? (
                  ""
                ) : count === 0 ? (
                  "No games match that just yet."
                ) : (
                  <>
                    <Text style={text.strong}>
                      {count} {count === 1 ? "game" : "games"}
                    </Text>
                    {choice.level === "fit" && myLevels ? ` at your level (${myLevels})` : " you could look at"}
                  </>
                )}
              </Text>
              {anyFilter ? (
                <Pressable accessibilityRole="button" hitSlop={10} onPress={() => setChoice(DEFAULTS)}>
                  <Text style={styles.clear}>Clear all</Text>
                </Pressable>
              ) : null}
            </View>
          </View>
        }
        renderItem={({ item }) => (
          <GameCard game={item} showDay={!day} mine={!!userId && item.players.some((p) => p.player_id === userId)} />
        )}
        ListEmptyComponent={
          feed.isPending ? (
            <ActivityIndicator style={{ marginTop: 40 }} color={colors.inkFaint} />
          ) : feed.isError ? (
            <Text style={[text.body, styles.empty]}>{feed.error.message}</Text>
          ) : (
            <View style={styles.emptyBox}>
              <Text style={styles.emptyTitle}>{anyFilter ? "Nothing matches that." : "No games posted yet."}</Text>
              <Text style={[text.body, { textAlign: "center" }]}>
                {anyFilter
                  ? "Widen the level, the day or the time, or post a game of your own. A posted game fills far more often than a message asking whether anybody is free."
                  : "Somebody has to go first, and it is a better deal than it sounds: the person who posts picks the court, the time and the level. Saturday afternoons fill fastest."}
              </Text>
              {anyFilter ? <Button variant="quiet" label="Clear the filters" onPress={() => setChoice(DEFAULTS)} /> : null}
              <Button label="Post a game" onPress={() => router.push("/games/new")} />
            </View>
          )
        }
      />
    </View>
  );
}

/** One day of the week strip: its name, its date, and how many games it holds. */
function Day({
  label,
  number,
  note,
  on,
  empty,
  onPress,
}: {
  label: string;
  number: string;
  note: string;
  on: boolean;
  empty?: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: on }}
      accessibilityLabel={label === "All" ? "Every day" : `${label} ${number}, ${note}`}
      onPress={onPress}
      style={[styles.day, on && styles.dayOn]}
    >
      <Text style={[styles.dayLabel, on && { color: colors.onBandSoft }]}>{label}</Text>
      <Text style={[styles.dayNumber, on && { color: colors.court }]}>{number}</Text>
      <Text style={[styles.dayNote, empty && { color: colors.muted }, on && { color: colors.court }]}>{note}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.paper },
  list: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 120 },
  topRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  post: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.court,
    alignItems: "center",
    justifyContent: "center",
  },
  filters: { gap: 14, marginBottom: 12 },
  bleed: { marginHorizontal: -20 },
  days: { paddingHorizontal: 20, gap: 8 },
  day: {
    width: 62,
    height: 74,
    borderRadius: 20,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.rule,
    alignItems: "center",
    justifyContent: "center",
    gap: 1,
  },
  dayOn: { backgroundColor: colors.band, borderColor: colors.band },
  dayLabel: { fontSize: 12, fontWeight: "600", color: colors.inkFaint },
  dayNumber: { fontFamily: "display", fontSize: 22, fontWeight: "800", letterSpacing: -0.9, color: colors.ink },
  dayNote: { fontSize: 10, fontWeight: "700", color: colors.courtText },
  chips: { paddingHorizontal: 20, gap: 8 },
  summary: { flexDirection: "row", alignItems: "center", gap: 12, marginTop: 2 },
  clear: { fontSize: 14, fontWeight: "700", color: colors.courtText },
  empty: { textAlign: "center", marginTop: 40 },
  emptyBox: { alignItems: "stretch", gap: 10, marginTop: 40, paddingHorizontal: 8 },
  emptyTitle: { fontFamily: "display", fontSize: 20, fontWeight: "800", color: colors.ink, textAlign: "center" },
});
