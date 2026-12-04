import { Link, router, useFocusEffect } from "expo-router";
import { useCallback, type ComponentType } from "react";
import { ActivityIndicator, FlatList, Pressable, RefreshControl, StyleSheet, View } from "react-native";

import { AlertIcon, CheckIcon, MessageIcon, ShieldIcon, StarIcon, UsersIcon, type IconProps } from "@/components/icons";
import { Text } from "@/components/text";
import { Button, text } from "@/components/ui";
import { colors } from "@/constants/theme";
import { useAlerts, useMarkAlertsRead } from "@/lib/alerts";
import { formatDay, formatTime } from "@/lib/format";
import { useScreenRefresh } from "@/lib/refresh";
import { useSession } from "@/lib/session";

/**
 * ALERTS: somebody joined your game, wrote in a thread, rated you, a place
 * opened. The database writes each one as a row (no polling, no third party),
 * so the app reads them like the website does. Opening the screen marks them
 * read. Every alert about a game opens that game.
 */
export default function Alerts() {
  const { profile, stage } = useSession();
  // The organiser area uses this screen too (O3): its own mark-read route, and
  // an alert about a game opens the organiser's view of it.
  const organiser = stage === "organiser";
  const alerts = useAlerts(profile?.id);
  const markRead = useMarkAlertsRead(profile?.id, organiser);
  const pull = useScreenRefresh(alerts.refetch);

  // Mark read when the screen is seen, not when the list first loads, so a
  // member who comes back later still sees which ones are new.
  useFocusEffect(
    useCallback(() => {
      return () => markRead.mutate();
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []),
  );

  return (
    <FlatList
      style={styles.page}
      contentContainerStyle={styles.list}
      data={alerts.data ?? []}
      keyExtractor={(a) => a.id}
      refreshControl={
        <RefreshControl {...pull} tintColor={colors.inkFaint} />
      }
      ItemSeparatorComponent={() => <View style={styles.rule} />}
      renderItem={({ item }) => {
        const body = (
          <View style={styles.row}>
            <View
              style={[styles.icon, !item.read_at && styles.iconNew]}
              accessibilityLabel={item.read_at ? undefined : "New"}
              accessible={!item.read_at}
            >
              <KindIcon kind={item.kind} color={item.read_at ? colors.inkFaint : colors.ink} />
            </View>
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={[styles.body, !item.read_at && styles.unread]}>{item.body}</Text>
              <Text style={text.small}>
                {formatDay(item.created_at)} {formatTime(item.created_at)}
              </Text>
            </View>
          </View>
        );
        return item.game_id ? (
          <Link
            href={
              organiser
                ? { pathname: "/organiser/games/[id]", params: { id: item.game_id } }
                : { pathname: "/games/[id]", params: { id: item.game_id } }
            }
            asChild
          >
            <Pressable accessibilityRole="button">{body}</Pressable>
          </Link>
        ) : (
          body
        );
      }}
      ListEmptyComponent={
        alerts.isPending ? (
          <ActivityIndicator style={{ marginTop: 40 }} color={colors.inkFaint} />
        ) : (
          <View style={styles.empty}>
            <Text style={styles.emptyTitle}>Nothing yet.</Text>
            <Text style={[text.body, { textAlign: "center" }]}>
              {alerts.isError
                ? alerts.error.message
                : organiser
                  ? "When a player asks to join, joins a game of your events or leaves one, it shows up here."
                  : "When somebody joins your game, writes in a thread you are in, or rates you, it shows up here."}
            </Text>
            <View style={{ alignSelf: "stretch" }}>
              <Button label="Find a game" onPress={() => router.navigate("/games")} />
            </View>
          </View>
        )
      }
    />
  );
}

/** The website's icon for each kind of alert (notifications/page.tsx). */
const ICONS: Record<string, ComponentType<IconProps>> = {
  game_joined: UsersIcon,
  game_left: AlertIcon,
  game_cancelled: AlertIcon,
  game_message: MessageIcon,
  game_full: CheckIcon,
  rating_received: StarIcon,
  report_filed: ShieldIcon,
  report_resolved: ShieldIcon,
  moderation_decision: ShieldIcon,
  waitlist_promoted: CheckIcon,
  waitlist_joined: UsersIcon,
  safety_exit: ShieldIcon,
  game_to_confirm: CheckIcon,
  game_to_rate: StarIcon,
  game_edited: AlertIcon,
  removed_from_game: AlertIcon,
  membership_requested: UsersIcon,
  membership_accepted: CheckIcon,
  membership_declined: AlertIcon,
  membership_removed: AlertIcon,
  event_posted: CheckIcon,
  event_changed: AlertIcon,
  game_activity: UsersIcon,
  game_finished: CheckIcon,
  event_finished: CheckIcon,
};

function KindIcon({ kind, color }: { kind: string; color: string }) {
  const Icon = ICONS[kind] ?? AlertIcon;
  return <Icon size={17} color={color} />;
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.paper },
  list: { padding: 16, paddingBottom: 40 },
  rule: { height: StyleSheet.hairlineWidth, backgroundColor: colors.line },
  row: { flexDirection: "row", gap: 12, paddingVertical: 14, alignItems: "flex-start" },
  icon: { width: 32, height: 32, borderRadius: 16, alignItems: "center", justifyContent: "center", backgroundColor: colors.chip },
  iconNew: { backgroundColor: colors.court },
  body: { fontSize: 16, lineHeight: 22, color: colors.inkSoft },
  unread: { color: colors.ink, fontWeight: "600" },
  empty: { alignItems: "center", gap: 8, marginTop: 48, paddingHorizontal: 24 },
  emptyTitle: { fontFamily: "display", fontSize: 20, fontWeight: "700", color: colors.ink },
});
