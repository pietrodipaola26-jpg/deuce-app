import { Link } from "expo-router";
import { useMemo, useState, type ReactNode } from "react";
import { ActivityIndicator, FlatList, Pressable, RefreshControl, ScrollView, StyleSheet, View } from "react-native";

import { PadelIcon, TennisIcon } from "@/components/icons";
import { Text } from "@/components/text";
import { GameCard } from "@/components/game-card";
import { Button, Chip, text } from "@/components/ui";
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

type Choice = {
  sport?: "tennis" | "padel";
  /** "fit" is the member's own levels, "any" every level, a number that level. */
  level: "fit" | "any" | number;
  day?: string;
  time?: TimeOfDay;
  openOnly: boolean;
};

/** As the website opens: games I fit, with a place left. */
const DEFAULTS: Choice = { level: "fit", openOnly: true };

/**
 * THE FEED: upcoming games at Bocconi, soonest first, with the website's
 * filters (sport, level, day, time, availability).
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

  const filters: FeedFilters = useMemo(
    () => ({
      sport: choice.sport,
      day,
      time: choice.time,
      level: typeof choice.level === "number" ? choice.level : undefined,
      openOnly: choice.openOnly,
      fitsMe:
        choice.level === "fit" && profile ? { tennis: profile.tennis_level, padel: profile.padel_level } : undefined,
    }),
    [choice, day, profile],
  );

  const feed = useFeed(profile?.community_id, filters);
  const userId = profile?.id;
  const pull = useScreenRefresh(feed.refetch);

  /** "Tennis 4 · Padel 2", or just the one they play. */
  const myLevels = [
    profile?.tennis_level != null ? `Tennis ${profile.tennis_level}` : null,
    profile?.padel_level != null ? `Padel ${profile.padel_level}` : null,
  ]
    .filter(Boolean)
    .join(" · ");

  const anyFilter =
    !!choice.sport || !!day || !!choice.time || choice.level !== "fit" || !choice.openOnly;
  const count = feed.data?.length;

  return (
    <View style={styles.page}>
      <FlatList
        data={feed.data ?? []}
        keyExtractor={(g) => g.id}
        contentContainerStyle={styles.list}
        ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
        refreshControl={<RefreshControl {...pull} tintColor={colors.inkFaint} />}
        ListHeaderComponent={
          <View style={styles.filters}>
            <Row label="Sport">
              <Chip label="Both" selected={!choice.sport} onPress={() => set({ sport: undefined })} />
              <Chip label="Tennis" icon={(color) => <TennisIcon size={14} color={color} />} selected={choice.sport === "tennis"} onPress={() => set({ sport: "tennis" })} />
              <Chip label="Padel" icon={(color) => <PadelIcon size={14} color={color} />} selected={choice.sport === "padel"} onPress={() => set({ sport: "padel" })} />
            </Row>
            <Row label="Level">
              <Chip
                label={myLevels ? `Games I fit (${myLevels})` : "Games I fit"}
                selected={choice.level === "fit"}
                onPress={() => set({ level: "fit" })}
              />
              <Chip label="Any level" selected={choice.level === "any"} onPress={() => set({ level: "any" })} />
              {LEVELS.map((l) => (
                <Chip
                  key={l.value}
                  label={`${l.value} ${l.name}`}
                  selected={choice.level === l.value}
                  onPress={() => set({ level: l.value })}
                />
              ))}
            </Row>
            <Row label="Day">
              <Chip label="Any day" selected={!day} onPress={() => set({ day: undefined })} />
              {days.map((d) => (
                <Chip key={d.key} label={d.label} selected={day === d.key} onPress={() => set({ day: d.key })} />
              ))}
            </Row>
            <Row label="Time">
              <Chip label="Any time" selected={!choice.time} onPress={() => set({ time: undefined })} />
              {TIMES.map((t) => (
                <Chip key={t.id} label={t.label} selected={choice.time === t.id} onPress={() => set({ time: t.id })} />
              ))}
            </Row>
            <Row label="Availability">
              <Chip label="Spots left" selected={choice.openOnly} onPress={() => set({ openOnly: true })} />
              <Chip label="Everything" selected={!choice.openOnly} onPress={() => set({ openOnly: false })} />
            </Row>
            <View style={styles.summary}>
              <Text style={[text.body, { flex: 1 }]}>
                {count === undefined
                  ? ""
                  : count === 0
                    ? "No games match that just yet."
                    : `${count} ${count === 1 ? "game" : "games"} you could play.`}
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
          <GameCard game={item} mine={!!userId && item.players.some((p) => p.player_id === userId)} />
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
              {anyFilter ? (
                <Button variant="quiet" label="Clear the filters" onPress={() => setChoice(DEFAULTS)} />
              ) : null}
            </View>
          )
        }
      />
      <View style={styles.fab}>
        <Link href="/games/new" asChild>
          <Pressable accessibilityRole="button" accessibilityLabel="Post a game" style={styles.fabButton}>
            <Text style={styles.fabText}>Post a game</Text>
          </Pressable>
        </Link>
      </View>
    </View>
  );
}

/** One filter: its name, then its choices in a line that scrolls sideways. */
function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <View style={{ gap: 6 }}>
      <Text style={styles.rowLabel}>{label}</Text>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.row}
        contentContainerStyle={styles.chips}
      >
        {children}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.paper },
  list: { padding: 16, paddingBottom: 120 },
  fab: { position: "absolute", left: 16, right: 16, bottom: 16 },
  fabButton: {
    minHeight: 54,
    borderRadius: 999,
    backgroundColor: colors.court,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOpacity: 0.12,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
  },
  fabText: { fontSize: 17, fontWeight: "700", color: colors.ink },
  filters: { gap: 10, marginBottom: 16 },
  rowLabel: { fontSize: 12, fontWeight: "700", letterSpacing: 0.5, color: colors.inkFaint, textTransform: "uppercase" },
  row: { marginHorizontal: -16 },
  chips: { paddingHorizontal: 16, gap: 8 },
  summary: { flexDirection: "row", alignItems: "center", gap: 12, marginTop: 4 },
  clear: { fontSize: 15, fontWeight: "500", color: colors.courtText },
  empty: { textAlign: "center", marginTop: 40 },
  emptyBox: { alignItems: "center", gap: 8, marginTop: 48, paddingHorizontal: 24 },
  emptyTitle: { fontFamily: "display", fontSize: 20, fontWeight: "700", color: colors.ink },
});
