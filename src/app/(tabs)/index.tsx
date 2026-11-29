import { Link, router } from "expo-router";
import { useCallback, type ReactNode } from "react";
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";

import { GameCard, type Badge } from "@/components/game-card";
import { Button, text } from "@/components/ui";
import { colors } from "@/constants/theme";
import { useAlerts } from "@/lib/alerts";
import { formatAgo } from "@/lib/format";
import { useHomeGames, type Game } from "@/lib/games";
import { gameState } from "@/lib/lifecycle";
import { useOrganisations } from "@/lib/organisations";
import { useScreenRefresh } from "@/lib/refresh";
import { useSession } from "@/lib/session";

const ALERTS = 3;
const ORGANISATIONS = 3;

/**
 * HOME, the website's (Deuce-repo/src/app/(app)/home/page.tsx), top to bottom:
 *
 *   1. Upcoming games: one row of the next games the member is in.
 *   2. Past games: one row of recent games, each marked with what is still
 *      theirs to do: "pending playing confirmation" while the players are
 *      saying whether it happened, "pending rating" once it was played and
 *      they have not rated everybody, nothing to do once both are done.
 *   3. Alerts, then Memberships.
 *
 * Open games to join are on the Games tab, not here.
 */
export default function Home() {
  const { profile } = useSession();
  const games = useHomeGames(profile?.id);
  const alerts = useAlerts(profile?.id);
  const organisations = useOrganisations(profile?.id);

  const { refetch: refetchGames } = games;
  const { refetch: refetchAlerts } = alerts;
  const { refetch: refetchOrganisations } = organisations;
  const pull = useScreenRefresh(
    useCallback(
      () => Promise.all([refetchGames(), refetchAlerts(), refetchOrganisations()]),
      [refetchGames, refetchAlerts, refetchOrganisations],
    ),
  );

  function badgeFor(g: Game): Badge | undefined {
    switch (gameState(g)) {
      case "answering":
        return { label: "Pending playing confirmation", tone: "danger" };
      case "played":
        return (games.data?.rated.get(g.id) ?? 0) < g.players.length - 1
          ? { label: "Pending rating", tone: "warn" }
          : { label: "Played", tone: "plain" };
      case "unfilled":
        return { label: "Did not fill", tone: "plain" };
      case "not_played":
        return { label: "Did not happen", tone: "plain" };
      case "unconfirmed":
        return { label: "Not confirmed", tone: "plain" };
      default:
        return undefined;
    }
  }

  return (
    <ScrollView
      style={styles.page}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl {...pull} tintColor={colors.inkFaint} />}
    >
      <Text style={styles.hello} accessibilityRole="header">
        {profile?.first_name ? `Hello, ${profile.first_name}.` : "Hello."}
      </Text>
      <Button label="Post a game" onPress={() => router.push("/games/new")} />

      <View style={styles.section}>
        <RowHeading title="Upcoming games" />
        {!games.data ? (
          <Waiting error={games.error} />
        ) : games.data.upcoming.length === 0 ? (
          <Text style={[text.body, styles.empty]}>
            Nothing in the diary yet.{" "}
            <Text style={text.link} accessibilityRole="link" onPress={() => router.navigate("/games")}>
              Find a game
            </Text>{" "}
            or post your own.
          </Text>
        ) : (
          <Row games={games.data.upcoming} render={(g) => <GameCard game={g} mine />} />
        )}
      </View>

      <View style={styles.section}>
        <RowHeading title="Past games" />
        {!games.data ? (
          <Waiting error={games.error} />
        ) : games.data.recent.length === 0 ? (
          <Text style={[text.body, styles.empty]}>Games you have played will appear here.</Text>
        ) : (
          <Row games={games.data.recent} render={(g) => <GameCard game={g} mine badge={badgeFor(g)} />} />
        )}
      </View>

      <Panel title="Alerts">
        {!alerts.data ? (
          <Waiting error={alerts.error} />
        ) : alerts.data.length === 0 ? (
          <Text style={[text.body, styles.empty]}>No alerts yet.</Text>
        ) : (
          alerts.data.slice(0, ALERTS).map((a, i) => (
            <View key={a.id} style={[styles.item, i > 0 && styles.rule]}>
              <Text style={[styles.alert, !a.read_at && styles.unread]}>{a.body}</Text>
              <Text style={text.small}>{formatAgo(a.created_at)}</Text>
            </View>
          ))
        )}
        <Button variant="quiet" label="All alerts" onPress={() => router.navigate("/alerts")} />
      </Panel>

      <Panel title="Memberships">
        {!organisations.data ? (
          <Waiting error={organisations.error} />
        ) : organisations.data.length === 0 ? (
          <Text style={[text.body, styles.empty]}>
            No organisations yet. When associations and clubs join Deuce, you can ask to become a member here.
          </Text>
        ) : (
          organisations.data.slice(0, ORGANISATIONS).map((o, i) => (
            <View key={o.id} style={[styles.item, styles.organisation, i > 0 && styles.rule]}>
              <View style={styles.avatar}>
                <Text style={styles.avatarText} numberOfLines={1} adjustsFontSizeToFit>
                  {o.acronym}
                </Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.organisationName} numberOfLines={1}>
                  {o.name}
                </Text>
                <Text style={text.small}>
                  {o.members} {o.members === 1 ? "member" : "members"}
                </Text>
              </View>
              {o.my_status === "member" ? (
                <Text style={[styles.status, styles.statusMember]}>Member</Text>
              ) : o.my_status === "requested" ? (
                <Text style={[styles.status, styles.statusRequested]}>Requested</Text>
              ) : null}
            </View>
          ))
        )}
      </Panel>
    </ScrollView>
  );
}

function RowHeading({ title }: { title: string }) {
  return (
    <View style={styles.rowHeading}>
      <Text style={styles.eyebrow} accessibilityRole="header">
        {title}
      </Text>
      <Link href="/my-games" asChild>
        <Pressable accessibilityRole="link" accessibilityLabel={`${title}: see all in My games`} hitSlop={12}>
          <Text style={styles.more}>My games →</Text>
        </Pressable>
      </Link>
    </View>
  );
}

/** One row of cards, scrolling sideways, the next one peeking in. */
function Row({ games, render }: { games: Game[]; render: (g: Game) => ReactNode }) {
  const { width } = useWindowDimensions();
  const card = games.length === 1 ? width - 32 : width - 64;
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      snapToInterval={card + 12}
      decelerationRate="fast"
      style={styles.row}
      contentContainerStyle={styles.rowContent}
    >
      {games.map((g) => (
        <View key={g.id} style={{ width: card }}>
          {render(g)}
        </View>
      ))}
    </ScrollView>
  );
}

function Panel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={styles.panel}>
      <Text style={styles.eyebrow} accessibilityRole="header">
        {title}
      </Text>
      {children}
    </View>
  );
}

function Waiting({ error }: { error: Error | null }) {
  return error ? (
    <Text style={[text.body, styles.empty]}>{error.message}</Text>
  ) : (
    <ActivityIndicator style={styles.empty} color={colors.inkFaint} />
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.paper },
  content: { padding: 16, paddingBottom: 40 },
  hello: { fontSize: 28, fontWeight: "700", letterSpacing: -0.5, color: colors.ink, marginBottom: 16 },
  section: { marginTop: 28 },
  rowHeading: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  eyebrow: { fontSize: 13, fontWeight: "700", letterSpacing: 0.5, color: colors.inkFaint, textTransform: "uppercase" },
  more: { fontSize: 15, fontWeight: "500", color: colors.courtText },
  row: { marginTop: 12, marginHorizontal: -16 },
  rowContent: { paddingHorizontal: 16, gap: 12 },
  empty: { marginTop: 12 },
  panel: { marginTop: 24, backgroundColor: colors.surface, borderRadius: 18, borderWidth: 1, borderColor: "#e3e9e4", padding: 16 },
  item: { paddingTop: 12, paddingBottom: 2, gap: 2 },
  rule: { marginTop: 10, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: "#dfe6e1" },
  alert: { fontSize: 15, lineHeight: 21, color: colors.inkSoft },
  unread: { color: colors.ink, fontWeight: "600" },
  organisation: { flexDirection: "row", alignItems: "center", gap: 12 },
  avatar: { width: 38, height: 38, borderRadius: 19, backgroundColor: colors.courtWash, alignItems: "center", justifyContent: "center", paddingHorizontal: 3 },
  avatarText: { fontSize: 12, fontWeight: "700", color: colors.courtText },
  organisationName: { fontSize: 15, fontWeight: "600", color: colors.ink },
  status: { fontSize: 12, fontWeight: "700", borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3, overflow: "hidden" },
  statusMember: { color: colors.ink, backgroundColor: colors.court },
  statusRequested: { color: colors.warn, backgroundColor: colors.warnWash },
});
