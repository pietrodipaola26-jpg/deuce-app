import { Link } from "expo-router";
import { Alert, Pressable, StyleSheet, View } from "react-native";

import { Avatar } from "@/components/avatar";
import { pieces } from "@/components/org-pieces";
import { StatusChip } from "@/components/status-chip";
import { Text } from "@/components/text";
import { colors, lift } from "@/constants/theme";
import { ApiError } from "@/lib/api";
import { formatDayMonth, playerName } from "@/lib/format";
import {
  useOrganiserAction,
  type OrganiserEvent,
  type OrganiserMember,
} from "@/lib/organiser";

const weekday = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Europe/Rome",
  weekday: "short",
});
const dayNumber = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Europe/Rome",
  day: "numeric",
});

/** The date block on an event: the weekday small in clay, the day large. */
export function DateBlock({
  iso,
  size = 58,
}: {
  iso: string | null;
  size?: number;
}) {
  return (
    <View style={[styles.date, { width: size, height: size + 6 }]}>
      <Text style={styles.dateDay}>
        {iso ? weekday.format(new Date(iso)) : "—"}
      </Text>
      <Text style={styles.dateNumber}>
        {iso ? dayNumber.format(new Date(iso)) : ""}
      </Text>
    </View>
  );
}

/** How full something is: a thin bar, clay once every place is taken. */
export function PlacesBar({
  taken,
  total,
  onNight,
}: {
  taken: number;
  total: number;
  onNight?: boolean;
}) {
  const share = total > 0 ? Math.min(1, taken / total) : 0;
  const full = total > 0 && taken >= total;
  return (
    <View
      style={[styles.track, onNight && { backgroundColor: colors.bandLine }]}
    >
      <View
        style={{
          flex: share,
          backgroundColor: full
            ? colors.clay
            : onNight
              ? colors.court
              : colors.band,
          borderRadius: 3,
        }}
      />
      <View style={{ flex: 1 - share }} />
    </View>
  );
}

/** One of the organiser's events: its date, title, games, places taken, state. */
export function OrganiserEventRow({ event: e }: { event: OrganiserEvent }) {
  const when =
    e.firstStart && e.lastEnd
      ? formatDayMonth(e.firstStart) === formatDayMonth(e.lastEnd)
        ? formatDayMonth(e.firstStart)
        : `${formatDayMonth(e.firstStart)} to ${formatDayMonth(e.lastEnd)}`
      : null;
  // The count includes cancelled games, which have no date, so a cancelled
  // event shows its count alone rather than "No games · 1 game".
  const count = `${e.gamesCount} ${e.gamesCount === 1 ? "game" : "games"}`;
  const full = e.spotsTotal > 0 && e.spotsTaken >= e.spotsTotal;
  return (
    <Link
      href={{ pathname: "/organiser/events/[id]", params: { id: e.id } }}
      asChild
    >
      <Pressable accessibilityRole="link">
        <View style={[styles.event, e.state !== "active" && { opacity: 0.75 }]}>
          <DateBlock iso={e.firstStart} />
          <View style={{ flex: 1, minWidth: 0, gap: 3 }}>
            <View style={styles.eventHead}>
              <Text style={styles.eventTitle} numberOfLines={1}>
                {e.title ?? e.description}
              </Text>
              {e.state === "cancelled" ? (
                <StatusChip label="Cancelled" tone="danger" />
              ) : e.state === "past" ? (
                <StatusChip label="Past" />
              ) : full ? (
                <StatusChip label="Full" tone="danger" />
              ) : (
                <StatusChip
                  label={
                    e.visibility === "members" ? "Members only" : "Open to all"
                  }
                  tone={e.visibility === "members" ? "accent" : "plain"}
                />
              )}
            </View>
            <Text style={pieces.small} numberOfLines={1}>
              {when ? `${when} · ${count}` : count}
            </Text>
            {e.spotsTotal > 0 ? (
              <View style={styles.places}>
                <View style={{ flex: 1 }}>
                  <PlacesBar taken={e.spotsTaken} total={e.spotsTotal} />
                </View>
                <Text
                  style={styles.placesText}
                  accessibilityLabel={`${e.spotsTaken} of ${e.spotsTotal} places taken`}
                >
                  {e.spotsTaken}/{e.spotsTotal}
                </Text>
              </View>
            ) : null}
          </View>
        </View>
      </Pressable>
    </Link>
  );
}

/** A request (Accept, Decline) or a member (Remove), as the website's MemberRow. */
export function MemberRow({
  member: m,
  first,
}: {
  member: OrganiserMember;
  first?: boolean;
}) {
  const action = useOrganiserAction();
  const name = playerName(m);
  const fail = (e: unknown) =>
    Alert.alert(
      "Not done",
      e instanceof ApiError ? e.message : "We could not do that just now.",
    );

  function answer(accept: boolean) {
    action.mutate(
      {
        method: "POST",
        path: `/organiser/members/${m.playerId}`,
        body: { accept },
      },
      { onError: fail },
    );
  }
  function remove() {
    Alert.alert(
      `Remove ${m.first_name ?? "this member"}?`,
      "They stop being a member and leave your members only games still to come. They can ask to join again.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Remove",
          style: "destructive",
          onPress: () =>
            action.mutate(
              { method: "DELETE", path: `/organiser/members/${m.playerId}` },
              { onError: fail },
            ),
        },
      ],
    );
  }

  return (
    <View style={[pieces.orgRow, !first && pieces.rule]}>
      {/* Not a link: as on the website, an organiser sees a member's name, not their player page (O4). */}
      <View style={styles.who}>
        <Avatar person={m} size={40} />
        <View style={{ flex: 1 }}>
          <Text style={pieces.orgName} numberOfLines={1}>
            {name}
          </Text>
          <Text style={pieces.small}>
            {m.status === "requested"
              ? `Asked ${formatDayMonth(m.requestedAt)}`
              : `Member since ${formatDayMonth(m.joinedAt ?? m.requestedAt)}`}
          </Text>
        </View>
      </View>
      {m.status === "requested" ? (
        <View style={styles.actions}>
          <Small
            label="Accept"
            strong
            disabled={action.isPending}
            onPress={() => answer(true)}
          />
          <Small
            label="Decline"
            disabled={action.isPending}
            onPress={() => answer(false)}
          />
        </View>
      ) : (
        <Small label="Remove" disabled={action.isPending} onPress={remove} />
      )}
    </View>
  );
}

/** Asks for the reason the players are told, then acts. */
export function askReason(
  then: (reason: string) => void,
  title = "Why?",
  message = "The players are told, with your reason.",
) {
  Alert.prompt(
    title,
    message,
    [
      { text: "Back", style: "cancel" },
      {
        text: "Confirm",
        style: "destructive",
        onPress: (reason?: string) => then(reason ?? ""),
      },
    ],
    "plain-text",
  );
}

export function Small({
  label,
  onPress,
  strong,
  danger,
  disabled,
}: {
  label: string;
  onPress: () => void;
  strong?: boolean;
  danger?: boolean;
  disabled?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={[styles.small, strong && styles.smallStrong]}
    >
      <Text
        style={[
          styles.smallText,
          strong && { color: colors.onBand },
          danger && { color: colors.danger },
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  who: { flex: 1, flexDirection: "row", alignItems: "center", gap: 12 },
  actions: { flexDirection: "row", gap: 6 },
  small: {
    height: 34,
    paddingHorizontal: 14,
    borderRadius: 999,
    borderWidth: 1.5,
    borderColor: colors.rule,
    justifyContent: "center",
  },
  smallStrong: { backgroundColor: colors.band, borderColor: colors.band },
  smallText: { fontSize: 13, fontWeight: "700", color: colors.ink },
  event: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    marginTop: 10,
    backgroundColor: colors.surface,
    borderRadius: 22,
    padding: 14,
    ...lift,
  },
  eventHead: { flexDirection: "row", alignItems: "center", gap: 8 },
  eventTitle: {
    flex: 1,
    fontFamily: "display",
    fontSize: 16,
    fontWeight: "800",
    letterSpacing: -0.3,
    color: colors.ink,
  },
  date: {
    borderRadius: 16,
    backgroundColor: colors.paper,
    alignItems: "center",
    justifyContent: "center",
  },
  dateDay: {
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 0.9,
    textTransform: "uppercase",
    color: colors.danger,
  },
  dateNumber: {
    fontFamily: "display",
    fontSize: 26,
    lineHeight: 28,
    fontWeight: "800",
    letterSpacing: -1.2,
    color: colors.ink,
  },
  track: {
    flexDirection: "row",
    height: 5,
    borderRadius: 3,
    overflow: "hidden",
    backgroundColor: colors.chip,
  },
  places: { flexDirection: "row", alignItems: "center", gap: 8, marginTop: 4 },
  placesText: { fontSize: 12, fontWeight: "700", color: colors.inkFaint },
});
