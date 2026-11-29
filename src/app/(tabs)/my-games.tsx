import { ActivityIndicator, RefreshControl, SectionList, StyleSheet, Text, View } from "react-native";

import { GameCard } from "@/components/game-card";
import { text } from "@/components/ui";
import { colors } from "@/constants/theme";
import { useMyGames } from "@/lib/games";
import { useScreenRefresh } from "@/lib/refresh";
import { useSession } from "@/lib/session";

/** MY GAMES: the games the member is in, coming and recent. */
export default function MyGames() {
  const { profile } = useSession();
  const mine = useMyGames(profile?.id);
  const pull = useScreenRefresh(mine.refetch);

  const sections = [
    { title: "Coming up", data: mine.data?.coming ?? [] },
    { title: "Recent", data: mine.data?.past ?? [] },
  ].filter((s) => s.data.length > 0);

  return (
    <SectionList
      style={styles.page}
      contentContainerStyle={styles.list}
      sections={sections}
      keyExtractor={(g) => g.id}
      stickySectionHeadersEnabled={false}
      refreshControl={
        <RefreshControl {...pull} tintColor={colors.inkFaint} />
      }
      renderSectionHeader={({ section }) => <Text style={styles.header}>{section.title}</Text>}
      ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
      renderItem={({ item }) => <GameCard game={item} mine />}
      ListEmptyComponent={
        mine.isPending ? (
          <ActivityIndicator style={{ marginTop: 40 }} color={colors.inkFaint} />
        ) : (
          <View style={styles.empty}>
            <Text style={styles.emptyTitle}>No games yet</Text>
            <Text style={[text.body, { textAlign: "center" }]}>
              {mine.isError ? mine.error.message : "Join a game from the feed, or post one, and it appears here."}
            </Text>
          </View>
        )
      }
    />
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.paper },
  list: { padding: 16, paddingBottom: 40 },
  header: { fontSize: 13, fontWeight: "700", letterSpacing: 0.5, color: colors.inkFaint, textTransform: "uppercase", marginTop: 8, marginBottom: 10 },
  empty: { alignItems: "center", gap: 8, marginTop: 48, paddingHorizontal: 24 },
  emptyTitle: { fontSize: 20, fontWeight: "700", color: colors.ink },
});
