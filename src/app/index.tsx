import { Link, Stack } from "expo-router";
import { useMemo, useState } from "react";
import { ActivityIndicator, FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from "react-native";

import { GameCard } from "@/components/game-card";
import { Chip, text } from "@/components/ui";
import { colors } from "@/constants/theme";
import { useAlerts } from "@/lib/alerts";
import { useFeed, type FeedFilters } from "@/lib/games";
import { useSession } from "@/lib/session";

type SportFilter = "all" | "tennis" | "padel";

/**
 * THE FEED: upcoming games at Bocconi, soonest first.
 *
 * As on the website it starts with the games the member could actually join,
 * at their own level in each sport, and one tap shows every level. Pull down
 * to read again.
 */
export default function Feed() {
  const { profile } = useSession();
  const alerts = useAlerts(profile?.id);
  const unread = (alerts.data ?? []).filter((a) => !a.read_at).length;
  const [sport, setSport] = useState<SportFilter>("all");
  const [fitsMe, setFitsMe] = useState(true);

  const filters: FeedFilters = useMemo(
    () => ({
      sport: sport === "all" ? undefined : sport,
      fitsMe: fitsMe && profile ? { tennis: profile.tennis_level, padel: profile.padel_level } : undefined,
    }),
    [sport, fitsMe, profile],
  );

  const feed = useFeed(profile?.community_id, filters);
  const userId = profile?.id;

  return (
    <View style={styles.page}>
      <Stack.Screen
        options={{
          title: "Games",
          headerLeft: () => (
            <Link href="/my-games" asChild>
              <Pressable accessibilityRole="button" hitSlop={12}>
                <Text style={styles.headerLink}>My games</Text>
              </Pressable>
            </Link>
          ),
          headerRight: () => (
            <View style={styles.headerRow}>
              <Link href="/alerts" asChild>
                <Pressable accessibilityRole="button" accessibilityLabel={unread ? `Alerts, ${unread} new` : "Alerts"} hitSlop={8}>
                  <Text style={styles.headerLink}>Alerts{unread ? ` · ${unread}` : ""}</Text>
                </Pressable>
              </Link>
              <Link href="/settings" asChild>
                <Pressable accessibilityRole="button" hitSlop={8}>
                  <Text style={styles.headerLink}>Me</Text>
                </Pressable>
              </Link>
            </View>
          ),
        }}
      />
      <FlatList
        data={feed.data ?? []}
        keyExtractor={(g) => g.id}
        contentContainerStyle={styles.list}
        ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
        refreshControl={
          <RefreshControl refreshing={feed.isRefetching} onRefresh={() => void feed.refetch()} tintColor={colors.inkFaint} />
        }
        ListHeaderComponent={
          <View style={styles.filters}>
            <View style={styles.chips}>
              {(["all", "tennis", "padel"] as const).map((s) => (
                <Chip
                  key={s}
                  label={s === "all" ? "All" : s === "tennis" ? "Tennis" : "Padel"}
                  selected={sport === s}
                  onPress={() => setSport(s)}
                />
              ))}
            </View>
            <View style={styles.chips}>
              <Chip label="At my level" selected={fitsMe} onPress={() => setFitsMe(true)} />
              <Chip label="Every level" selected={!fitsMe} onPress={() => setFitsMe(false)} />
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
              <Text style={styles.emptyTitle}>No games yet</Text>
              <Text style={[text.body, { textAlign: "center" }]}>
                {fitsMe
                  ? "Nothing at your level right now. Try every level, or post the game you want to play."
                  : "Nobody has posted a game yet. Post the one you want to play."}
              </Text>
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

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.paper },
  list: { padding: 16, paddingBottom: 120 },
  fab: { position: "absolute", left: 16, right: 16, bottom: 32 },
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
  chips: { flexDirection: "row", gap: 8 },
  headerRow: { flexDirection: "row", gap: 16 },
  headerLink: { fontSize: 16, color: colors.courtText, fontWeight: "500" },
  empty: { textAlign: "center", marginTop: 40 },
  emptyBox: { alignItems: "center", gap: 8, marginTop: 48, paddingHorizontal: 24 },
  emptyTitle: { fontSize: 20, fontWeight: "700", color: colors.ink },
});
