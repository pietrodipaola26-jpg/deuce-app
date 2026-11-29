import { Stack } from "expo-router";
import { useMemo, useState } from "react";
import { ActivityIndicator, FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from "react-native";

import { GameCard } from "@/components/game-card";
import { Chip, text } from "@/components/ui";
import { colors } from "@/constants/theme";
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
  const { profile, signOut } = useSession();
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
          headerRight: () => (
            <Pressable accessibilityRole="button" onPress={signOut} hitSlop={12}>
              <Text style={styles.headerLink}>Sign out</Text>
            </Pressable>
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
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.paper },
  list: { padding: 16, paddingBottom: 40 },
  filters: { gap: 10, marginBottom: 16 },
  chips: { flexDirection: "row", gap: 8 },
  headerLink: { fontSize: 16, color: colors.courtText, fontWeight: "500" },
  empty: { textAlign: "center", marginTop: 40 },
  emptyBox: { alignItems: "center", gap: 8, marginTop: 48, paddingHorizontal: 24 },
  emptyTitle: { fontSize: 20, fontWeight: "700", color: colors.ink },
});
