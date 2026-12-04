import { Link } from "expo-router";
import { Alert, Pressable, StyleSheet, View } from "react-native";

import { Avatar } from "@/components/avatar";
import { pieces } from "@/components/org-pieces";
import { StatusChip } from "@/components/status-chip";
import { Text } from "@/components/text";
import { colors } from "@/constants/theme";
import { ApiError } from "@/lib/api";
import { formatDayMonth, playerName } from "@/lib/format";
import { useOrganiserAction, type OrganiserEvent, type OrganiserMember } from "@/lib/organiser";

/** One of the organiser's events: title, when, places taken, state. */
export function OrganiserEventRow({ event: e }: { event: OrganiserEvent }) {
  const when =
    e.firstStart && e.lastEnd
      ? formatDayMonth(e.firstStart) === formatDayMonth(e.lastEnd)
        ? formatDayMonth(e.firstStart)
        : `${formatDayMonth(e.firstStart)} to ${formatDayMonth(e.lastEnd)}`
      : "No games";
  return (
    <Link href={{ pathname: "/organiser/events/[id]", params: { id: e.id } }} asChild>
      <Pressable accessibilityRole="link">
        <View style={pieces.card}>
          <Text style={pieces.orgName} numberOfLines={1}>
            {e.title ?? e.description}
          </Text>
          <Text style={pieces.small}>
            {when} · {e.gamesCount} {e.gamesCount === 1 ? "game" : "games"} · {e.spotsTaken} of {e.spotsTotal} places taken
          </Text>
          <View style={pieces.chips}>
            <StatusChip label={e.visibility === "members" ? "Members only" : "Open to all"} tone={e.visibility === "members" ? "accent" : "plain"} />
            {e.state === "cancelled" ? <StatusChip label="Cancelled" tone="danger" /> : null}
            {e.state === "past" ? <StatusChip label="Past" /> : null}
          </View>
        </View>
      </Pressable>
    </Link>
  );
}

/** A request (Accept, Decline) or a member (Remove), as the website's MemberRow. */
export function MemberRow({ member: m, first }: { member: OrganiserMember; first?: boolean }) {
  const action = useOrganiserAction();
  const name = playerName(m);
  const fail = (e: unknown) => Alert.alert("Not done", e instanceof ApiError ? e.message : "We could not do that just now.");

  function answer(accept: boolean) {
    action.mutate({ method: "POST", path: `/organiser/members/${m.playerId}`, body: { accept } }, { onError: fail });
  }
  function remove() {
    Alert.alert(
      `Remove ${m.first_name ?? "this member"}?`,
      "They stop being a member and leave your members only games still to come. They can ask to join again.",
      [
        { text: "Cancel", style: "cancel" },
        { text: "Remove", style: "destructive", onPress: () => action.mutate({ method: "DELETE", path: `/organiser/members/${m.playerId}` }, { onError: fail }) },
      ],
    );
  }

  return (
    <View style={[pieces.orgRow, !first && pieces.rule]}>
      {/* Not a link: as on the website, an organiser sees a member's name, not their player page (O4). */}
      <View style={styles.who}>
        <Avatar person={m} size={36} />
        <View style={{ flex: 1 }}>
          <Text style={pieces.orgName} numberOfLines={1}>
            {name}
          </Text>
          <Text style={pieces.small}>
            {m.status === "requested" ? `Asked ${formatDayMonth(m.requestedAt)}` : `Member since ${formatDayMonth(m.joinedAt ?? m.requestedAt)}`}
          </Text>
        </View>
      </View>
      {m.status === "requested" ? (
        <View style={styles.actions}>
          <Small label="Accept" strong disabled={action.isPending} onPress={() => answer(true)} />
          <Small label="Decline" disabled={action.isPending} onPress={() => answer(false)} />
        </View>
      ) : (
        <Small label="Remove" disabled={action.isPending} onPress={remove} />
      )}
    </View>
  );
}

/** Asks for the reason the players are told, then acts. */
export function askReason(then: (reason: string) => void, title = "Why?", message = "The players are told, with your reason.") {
  Alert.prompt(title, message, [
    { text: "Back", style: "cancel" },
    { text: "Confirm", style: "destructive", onPress: (reason?: string) => then(reason ?? "") },
  ], "plain-text");
}

export function Small({ label, onPress, strong, danger, disabled }: { label: string; onPress: () => void; strong?: boolean; danger?: boolean; disabled?: boolean }) {
  return (
    <Pressable accessibilityRole="button" disabled={disabled} onPress={onPress} style={[styles.small, strong && styles.smallStrong]}>
      <Text style={[styles.smallText, danger && { color: colors.danger }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  who: { flex: 1, flexDirection: "row", alignItems: "center", gap: 12 },
  actions: { flexDirection: "row", gap: 6 },
  small: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 999, borderWidth: 1, borderColor: colors.line },
  smallStrong: { backgroundColor: colors.court, borderColor: colors.court },
  smallText: { fontSize: 13, fontWeight: "600", color: colors.ink },
});
