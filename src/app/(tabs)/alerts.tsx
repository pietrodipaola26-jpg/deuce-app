import { Link, router, useFocusEffect } from "expo-router";
import { useCallback, type ComponentType } from "react";
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, StyleSheet, View } from "react-native";

import { AlertIcon, CheckIcon, MessageIcon, ShieldIcon, StarIcon, UsersIcon, type IconProps } from "@/components/icons";
import { StatusChip } from "@/components/status-chip";
import { Text } from "@/components/text";
import { Button, text } from "@/components/ui";
import { colors, lift } from "@/constants/theme";
import { useAlerts, useMarkAlertsRead } from "@/lib/alerts";
import { formatAgo, formatDay, formatTime } from "@/lib/format";
import { useScreenRefresh } from "@/lib/refresh";
import { useSession } from "@/lib/session";

type Alert = NonNullable<ReturnType<typeof useAlerts>["data"]>[number];

const dayKey = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Rome", year: "numeric", month: "2-digit", day: "2-digit" });

/**
 * ALERTS: somebody joined your game, wrote in a thread, rated you, a place
 * opened. The database writes each one as a row (no polling, no third party),
 * so the app reads them like the website does. Today's come first, then the
 * rest. Leaving the screen marks them read, and so does "Mark all read". Every
 * alert about a game opens that game.
 */
export default function Alerts() {
  const { profile, stage } = useSession();
  // The organiser area uses this screen too (O3): its own mark-read route, and
  // an alert about a game opens the organiser's view of it.
  const organiser = stage === "organiser";
  const alerts = useAlerts(profile?.id);
  const markRead = useMarkAlertsRead(profile?.id, organiser);
  const pull = useScreenRefresh(alerts.refetch);

  // Mark read when the screen is left, not when the list first loads, so a
  // member who comes back later still sees which ones are new.
  useFocusEffect(
    useCallback(() => {
      return () => markRead.mutate();
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []),
  );

  const all = alerts.data ?? [];
  const today = dayKey.format(new Date());
  const todays = all.filter((a) => dayKey.format(new Date(a.created_at)) === today);
  const earlier = all.filter((a) => dayKey.format(new Date(a.created_at)) !== today);
  const unread = all.filter((a) => !a.read_at).length;

  return (
    <ScrollView
      style={styles.page}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl {...pull} tintColor={colors.inkFaint} />}
    >
      {alerts.isPending ? (
        <ActivityIndicator style={{ marginTop: 40 }} color={colors.inkFaint} />
      ) : all.length === 0 ? (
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
      ) : (
        <>
          {unread > 0 ? (
            <View style={styles.top}>
              <StatusChip label={`${unread} new`} tone="danger" />
              <Pressable accessibilityRole="button" hitSlop={10} onPress={() => markRead.mutate()} disabled={markRead.isPending}>
                <Text style={styles.markAll}>Mark all read</Text>
              </Pressable>
            </View>
          ) : null}
          {todays.length > 0 ? <Section title="Today" alerts={todays} organiser={organiser} today /> : null}
          {earlier.length > 0 ? <Section title={todays.length > 0 ? "Earlier" : "Recent"} alerts={earlier} organiser={organiser} /> : null}
        </>
      )}
    </ScrollView>
  );
}

function Section({ title, alerts, organiser, today }: { title: string; alerts: Alert[]; organiser: boolean; today?: boolean }) {
  return (
    <View style={{ marginTop: 18 }}>
      <Text style={[text.eyebrow, { marginBottom: 10 }]}>{title}</Text>
      <View style={styles.list}>
        {alerts.map((a, i) => (
          <Row key={a.id} alert={a} organiser={organiser} first={i === 0} today={today} />
        ))}
      </View>
    </View>
  );
}

function Row({ alert: a, organiser, first, today }: { alert: Alert; organiser: boolean; first: boolean; today?: boolean }) {
  const fresh = !a.read_at;
  const look = LOOKS[KIND_LOOK[a.kind] ?? "plain"];
  const Icon = ICONS[a.kind] ?? AlertIcon;
  const body = (
    <View style={[styles.row, !first && styles.rule]}>
      {fresh ? <View style={styles.newDot} accessible accessibilityLabel="New" /> : null}
      <View style={[styles.icon, { backgroundColor: look.bg }]}>
        <Icon size={17} color={look.fg} />
      </View>
      <View style={{ flex: 1, gap: 3 }}>
        <Text style={[styles.body, fresh && styles.unread]}>{a.body}</Text>
        <Text style={styles.when}>
          {today ? formatAgo(a.created_at) : `${formatDay(a.created_at)} ${formatTime(a.created_at)}`}
        </Text>
      </View>
    </View>
  );
  return a.game_id ? (
    <Link
      href={
        organiser
          ? { pathname: "/organiser/games/[id]", params: { id: a.game_id } }
          : { pathname: "/games/[id]", params: { id: a.game_id } }
      }
      asChild
    >
      <Pressable accessibilityRole="button">{body}</Pressable>
    </Link>
  ) : (
    body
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

/** Good news on acid green, done on night, a change to look at in clay, a nudge on pale green, the rest grey. */
type Look = "good" | "done" | "change" | "nudge" | "plain";
const LOOKS: Record<Look, { bg: string; fg: string }> = {
  good: { bg: colors.court, fg: colors.ink },
  done: { bg: colors.band, fg: colors.court },
  change: { bg: colors.dangerWash, fg: colors.danger },
  nudge: { bg: colors.courtWash, fg: colors.courtText },
  plain: { bg: colors.chip, fg: colors.inkSoft },
};
const KIND_LOOK: Record<string, Look> = {
  game_joined: "good",
  waitlist_joined: "good",
  membership_requested: "good",
  game_activity: "good",
  game_full: "done",
  waitlist_promoted: "done",
  membership_accepted: "done",
  event_posted: "done",
  game_left: "change",
  game_cancelled: "change",
  game_edited: "change",
  removed_from_game: "change",
  membership_declined: "change",
  membership_removed: "change",
  event_changed: "change",
  rating_received: "nudge",
  game_to_confirm: "nudge",
  game_to_rate: "nudge",
};

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.paper },
  content: { paddingHorizontal: 20, paddingTop: 4, paddingBottom: 120 },
  top: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: 6 },
  markAll: { fontSize: 14, fontWeight: "700", color: colors.courtText },
  list: { backgroundColor: colors.surface, borderRadius: 22, overflow: "hidden", ...lift },
  row: { flexDirection: "row", gap: 12, paddingVertical: 14, paddingHorizontal: 16, alignItems: "flex-start" },
  rule: { borderTopWidth: 1, borderTopColor: colors.line },
  newDot: { position: "absolute", left: 6, top: 30, width: 6, height: 6, borderRadius: 3, backgroundColor: colors.clay },
  icon: { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center" },
  body: { fontSize: 15, lineHeight: 21, fontWeight: "500", color: colors.inkSoft },
  unread: { color: colors.ink, fontWeight: "700" },
  when: { fontSize: 12, fontWeight: "600", color: colors.muted },
  empty: { alignItems: "center", gap: 8, marginTop: 48, paddingHorizontal: 24 },
  emptyTitle: { fontFamily: "display", fontSize: 20, fontWeight: "800", color: colors.ink },
});
