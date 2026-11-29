import { router } from "expo-router";
import { ActivityIndicator, RefreshControl, SectionList, StyleSheet, View } from "react-native";

import { GameCard } from "@/components/game-card";
import { Text } from "@/components/text";
import { Button, text } from "@/components/ui";
import { colors } from "@/constants/theme";
import { useMyGames } from "@/lib/games";
import { useScreenRefresh } from "@/lib/refresh";
import { useSession } from "@/lib/session";

/**
 * MY GAMES, the website's page: everything the member is in, sorted by where each
 * game is in its life, not by its start time, with what is still theirs to do.
 */
export default function MyGames() {
  const { profile } = useSession();
  const mine = useMyGames(profile?.id);
  const pull = useScreenRefresh(mine.refetch);
  const d = mine.data;

  const sections = d
    ? [
        { title: "Coming up", lead: null, data: d.comingUp },
        {
          title: "Waiting on a result",
          lead: "Over, and the players are being asked whether it happened. Ratings open once half of them say yes; answers close three days after the game.",
          data: d.waiting,
        },
        { title: "Played", lead: "Open one to rate the people you played, and to read the thread back.", data: d.played },
        { title: "Did not go ahead", lead: null, data: d.notAhead },
        // "Coming up" is always shown, so an empty diary says so.
      ].filter((s, i) => i === 0 || s.data.length > 0)
    : [];

  return (
    <SectionList
      style={styles.page}
      contentContainerStyle={styles.list}
      sections={sections}
      keyExtractor={(g) => g.id}
      stickySectionHeadersEnabled={false}
      refreshControl={<RefreshControl {...pull} tintColor={colors.inkFaint} />}
      ListHeaderComponent={
        <View style={{ gap: 12 }}>
          <Text style={styles.heading} accessibilityRole="header">
            What you are playing.
          </Text>
          {d && d.toConfirm > 0 ? (
            <Text style={styles.notice}>
              {d.toConfirm === 1
                ? "One of your games is asking whether it happened."
                : `${d.toConfirm} of your games are asking whether they happened.`}{" "}
              Ratings open once half the players say yes.
            </Text>
          ) : null}
          {d && d.toRate > 0 ? (
            <Text style={styles.notice}>
              You have {d.toRate} played {d.toRate === 1 ? "game" : "games"} to rate. Ten seconds each, and it is the
              whole reason the next person can trust this.
            </Text>
          ) : null}
        </View>
      }
      renderSectionHeader={({ section }) => (
        <View style={styles.section}>
          <Text style={styles.title} accessibilityRole="header">
            {section.title}
          </Text>
          {section.lead ? <Text style={text.body}>{section.lead}</Text> : null}
        </View>
      )}
      renderSectionFooter={({ section }) =>
        section.title === "Coming up" && section.data.length === 0 ? (
          <View style={styles.empty}>
            <Text style={styles.emptyTitle}>Nothing in the diary.</Text>
            <Text style={[text.body, { textAlign: "center" }]}>
              Join something this week. The week you play twice is the week Deuce starts working.
            </Text>
            <View style={{ alignSelf: "stretch" }}>
              <Button label="Find a game" onPress={() => router.navigate("/games")} />
              <Button variant="quiet" label="Post one" onPress={() => router.push("/games/new")} />
            </View>
          </View>
        ) : null
      }
      ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
      renderItem={({ item }) => <GameCard game={item} mine />}
      ListEmptyComponent={
        mine.isError ? (
          <Text style={[text.body, styles.empty]}>{mine.error.message}</Text>
        ) : (
          <ActivityIndicator style={{ marginTop: 40 }} color={colors.inkFaint} />
        )
      }
    />
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.paper },
  list: { padding: 16, paddingBottom: 40 },
  heading: { fontFamily: "display", fontSize: 28, fontWeight: "600", letterSpacing: -0.5, color: colors.ink },
  notice: { fontSize: 14, lineHeight: 21, color: colors.courtText, backgroundColor: colors.courtWash, borderRadius: 16, paddingHorizontal: 16, paddingVertical: 12, overflow: "hidden" },
  section: { marginTop: 24, marginBottom: 12, gap: 6 },
  title: { fontFamily: "display", fontSize: 20, fontWeight: "500", color: colors.ink },
  empty: { alignItems: "center", gap: 8, marginTop: 12, paddingHorizontal: 16, textAlign: "center" },
  emptyTitle: { fontFamily: "display", fontSize: 20, fontWeight: "700", color: colors.ink },
});
