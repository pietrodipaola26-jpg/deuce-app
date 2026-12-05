import { Link, router, Tabs } from "expo-router";
import { useCallback } from "react";
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { SymbolView } from "expo-symbols";

import { Mono, pieces } from "@/components/org-pieces";
import { MemberRow, OrganiserEventRow, PlacesBar } from "@/components/organiser-pieces";
import { StatusChip } from "@/components/status-chip";
import { Text } from "@/components/text";
import { Button } from "@/components/ui";
import { colors, lift } from "@/constants/theme";
import { useAlerts } from "@/lib/alerts";
import { useEventGames } from "@/lib/games";
import { formatAgo, formatDay, formatTime } from "@/lib/format";
import { useMyOrganisation, useOrganiserEvents, useOrganiserMembers, type OrganiserEvent } from "@/lib/organiser";
import { useScreenRefresh } from "@/lib/refresh";
import { useSession } from "@/lib/session";

const EVENTS = 3;
const REQUESTS = 4;

const today = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Rome", weekday: "long", day: "numeric", month: "long" });

/**
 * THE ORGANISER'S HOME, the website's /organiser (00043): Create event,
 * upcoming and past events, then Alerts and Members, requests first,
 * answerable from here. The next event leads, on night.
 */
export default function OrganiserHome() {
  const { profile } = useSession();
  const insets = useSafeAreaInsets();
  const org = useMyOrganisation(profile?.id);
  const events = useOrganiserEvents(profile?.id);
  const members = useOrganiserMembers(profile?.id);
  const alerts = useAlerts(profile?.id);
  const pull = useScreenRefresh(
    useCallback(
      () => Promise.all([org.refetch(), events.refetch(), members.refetch(), alerts.refetch()]),
      // eslint-disable-next-line react-hooks/exhaustive-deps
      [],
    ),
  );
  const upcoming = (events.data ?? [])
    .filter((e) => e.state === "active")
    .sort((a, b) => (a.firstStart ?? "~").localeCompare(b.firstStart ?? "~"));
  const past = (events.data ?? []).filter((e) => e.state !== "active");
  const [next, ...later] = upcoming;
  const requests = (members.data ?? []).filter((m) => m.status === "requested");
  const memberCount = (members.data ?? []).filter((m) => m.status === "member").length;
  const o = org.data;

  return (
    <ScrollView
      style={pieces.page}
      contentContainerStyle={[pieces.content, { paddingTop: insets.top + 12 }]}
      refreshControl={<RefreshControl {...pull} tintColor={colors.inkFaint} />}
    >
      <Tabs.Screen options={{ headerShown: false }} />
      <View style={styles.org}>
        {o ? <Mono name={o.name} acronym={o.acronym} tint={o.tint} size={44} lit /> : <View style={{ height: 44 }} />}
        <View style={{ flex: 1 }}>
          <Text style={styles.orgName} numberOfLines={1} accessibilityRole="header">
            {o?.name ?? " "}
          </Text>
          <Text style={pieces.small}>Organiser</Text>
        </View>
      </View>

      <Text style={[pieces.eyebrow, { marginTop: 22 }]}>{today.format(new Date())}</Text>
      <Text style={[pieces.title, { marginTop: 6 }]}>{next ? "Your next event" : "Nothing posted yet"}</Text>

      {events.isPending ? (
        <ActivityIndicator style={{ marginTop: 24 }} color={colors.inkFaint} />
      ) : next ? (
        <NextEvent event={next} />
      ) : (
        <View style={styles.night}>
          <Text style={styles.nightText}>
            An event is a set of up to 15 games, open to all players or for your members only. Post one and it shows up
            in Events for every player.
          </Text>
          <View style={{ marginTop: 16 }}>
            <Button label="Create event" onPress={() => router.push("/organiser/events/new")} />
          </View>
        </View>
      )}

      {requests.length > 0 ? (
        <View style={styles.requests}>
          <Pressable accessibilityRole="link" onPress={() => router.navigate("/organiser/members")}>
            <View style={styles.requestsHead}>
              <Text style={styles.requestsCount}>{requests.length}</Text>
              <View style={{ flex: 1 }}>
                <Text style={styles.requestsTitle}>{requests.length === 1 ? "person asked to join" : "people asked to join"}</Text>
                <Text style={styles.requestsSub}>Oldest asked {formatAgo(requests[requests.length - 1].requestedAt)}</Text>
              </View>
            </View>
          </Pressable>
          <View style={styles.requestsList}>
            {requests.slice(0, REQUESTS).map((m, i) => (
              <MemberRow key={m.playerId} member={m} first={i === 0} />
            ))}
          </View>
        </View>
      ) : null}

      <View style={styles.tiles}>
        <Pressable accessibilityRole="link" style={{ flex: 1 }} onPress={() => router.navigate("/organiser/members")}>
          <View style={[styles.tile, styles.tileWhite]}>
            <Text style={pieces.small}>Members</Text>
            <Text style={styles.tileValue}>{members.isPending ? "–" : memberCount}</Text>
            <Text style={styles.tileNote}>{o ? `${o.events_hosted} ${o.events_hosted === 1 ? "event" : "events"} hosted` : " "}</Text>
          </View>
        </Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel="Create event" style={{ flex: 1 }} onPress={() => router.push("/organiser/events/new")}>
          <View style={[styles.tile, styles.tileLit]}>
            <View style={styles.plus}>
              <SymbolView name="plus" size={18} weight="bold" tintColor={colors.court} />
            </View>
            <Text style={styles.tileAction}>{"Create\nevent"}</Text>
          </View>
        </Pressable>
      </View>

      {later.length > 0 ? (
        <>
          <Head title="Coming up" link="My events" />
          {later.slice(0, EVENTS).map((e) => (
            <OrganiserEventRow key={e.id} event={e} />
          ))}
        </>
      ) : null}

      {past.length > 0 ? (
        <>
          <Head title="Past events" link={later.length > 0 ? undefined : "My events"} />
          {past.slice(0, EVENTS).map((e) => (
            <OrganiserEventRow key={e.id} event={e} />
          ))}
        </>
      ) : null}

      <Head title="Alerts" link="All alerts" to="/organiser/alerts" />
      <View style={pieces.panel}>
        {(alerts.data ?? []).length === 0 ? (
          <Text style={[pieces.soft, { paddingVertical: 14 }]}>No alerts yet.</Text>
        ) : (
          (alerts.data ?? []).slice(0, 3).map((a, i) => (
            <View key={a.id} style={[styles.alert, i > 0 && pieces.rule]}>
              {!a.read_at ? <View style={styles.newDot} accessible accessibilityLabel="New" /> : null}
              <View style={{ flex: 1 }}>
                <Text style={[pieces.soft, !a.read_at && { color: colors.ink, fontWeight: "700" }]}>{a.body}</Text>
                <Text style={pieces.small}>{formatAgo(a.created_at)}</Text>
              </View>
            </View>
          ))
        )}
      </View>
    </ScrollView>
  );
}

/** A section title with a link on the right. */
function Head({ title, link, to = "/organiser/events" }: { title: string; link?: string; to?: "/organiser/events" | "/organiser/alerts" }) {
  return (
    <View style={styles.head}>
      <Text style={styles.h2} accessibilityRole="header">
        {title}
      </Text>
      {link ? (
        <Link href={to} asChild>
          <Pressable accessibilityRole="link" hitSlop={8}>
            <Text style={styles.link}>{link}</Text>
          </Pressable>
        </Link>
      ) : null}
    </View>
  );
}

/** When the next game still to come starts: not cancelled, not begun. */
function nextStart(games: { starts_at: string; status: string }[]) {
  const now = Date.now();
  return games.find((g) => g.status !== "cancelled" && Date.parse(g.starts_at) >= now)?.starts_at ?? null;
}

/**
 * The next event, on night: the day and time of its next game large, places
 * taken, and the way in. An event under way can have games behind it, so the
 * date shown is the next game still to start, not the event's first.
 */
function NextEvent({ event: e }: { event: OrganiserEvent }) {
  const open = () => router.push({ pathname: "/organiser/events/[id]", params: { id: e.id } });
  const games = useEventGames(e.id);
  const when = nextStart(games.data ?? []) ?? (games.isPending ? null : e.firstStart);
  return (
    <Pressable accessibilityRole="link" onPress={open}>
      <View style={styles.night}>
        <View style={styles.nightTop}>
          <StatusChip label={e.visibility === "members" ? "Members only" : "Open to all"} tone="live" />
          <Text style={styles.games}>
            {e.gamesCount} {e.gamesCount === 1 ? "game" : "games"}
          </Text>
        </View>
        {when ? (
          <View style={{ marginTop: 16 }}>
            <Text style={styles.bigDay}>{formatDay(when)}</Text>
            <Text style={styles.bigTime}>{formatTime(when)}</Text>
          </View>
        ) : null}
        <Text style={styles.nightTitle} numberOfLines={2}>
          {e.title ?? e.description}
        </Text>
        <View style={styles.nightPlaces}>
          <View style={{ flex: 1 }}>
            <PlacesBar taken={e.spotsTaken} total={e.spotsTotal} onNight />
          </View>
          <Text style={styles.nightPlacesText}>
            {e.spotsTaken} of {e.spotsTotal} places taken
          </Text>
        </View>
        <View style={styles.manage}>
          <Text style={styles.manageText}>Manage event</Text>
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  org: { flexDirection: "row", alignItems: "center", gap: 12 },
  orgName: { fontFamily: "display", fontSize: 17, fontWeight: "800", letterSpacing: -0.4, color: colors.ink },
  night: { marginTop: 14, backgroundColor: colors.band, borderRadius: 28, padding: 22 },
  nightTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  games: {
    fontSize: 12,
    fontWeight: "700",
    color: colors.onBandSoft,
    backgroundColor: colors.bandRaised,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
    overflow: "hidden",
  },
  bigDay: { fontFamily: "display", fontSize: 52, lineHeight: 52, fontWeight: "800", letterSpacing: -2.6, color: colors.court },
  bigTime: { fontFamily: "display", fontSize: 52, lineHeight: 54, fontWeight: "800", letterSpacing: -2.6, color: colors.onBand },
  nightTitle: { marginTop: 12, fontFamily: "display", fontSize: 20, fontWeight: "800", letterSpacing: -0.6, color: colors.onBand },
  nightText: { fontSize: 15, lineHeight: 22, fontWeight: "500", color: colors.onBandSoft },
  nightPlaces: { flexDirection: "row", alignItems: "center", gap: 10, marginTop: 14 },
  nightPlacesText: { fontSize: 13, fontWeight: "700", color: colors.onBand },
  manage: {
    marginTop: 18,
    height: 48,
    borderRadius: 999,
    borderWidth: 1.5,
    borderColor: colors.bandLine,
    alignItems: "center",
    justifyContent: "center",
  },
  manageText: { fontSize: 15, fontWeight: "700", color: colors.onBand },
  requests: { marginTop: 12, backgroundColor: colors.dangerWash, borderRadius: 24, padding: 16 },
  requestsHead: { flexDirection: "row", alignItems: "center", gap: 14 },
  requestsCount: { fontFamily: "display", fontSize: 36, fontWeight: "800", letterSpacing: -1.8, color: colors.danger },
  requestsTitle: { fontFamily: "display", fontSize: 16, fontWeight: "800", letterSpacing: -0.3, color: colors.ink },
  requestsSub: { fontSize: 13, fontWeight: "500", color: colors.danger },
  requestsList: { marginTop: 12, backgroundColor: colors.surface, borderRadius: 18, paddingHorizontal: 14 },
  tiles: { flexDirection: "row", gap: 10, marginTop: 12 },
  tile: { minHeight: 128, borderRadius: 24, padding: 16 },
  tileWhite: { backgroundColor: colors.surface, ...lift },
  tileLit: { backgroundColor: colors.court, justifyContent: "space-between" },
  tileValue: { marginTop: 4, fontFamily: "display", fontSize: 34, fontWeight: "800", letterSpacing: -1.6, color: colors.ink },
  tileNote: { fontSize: 12, fontWeight: "700", color: colors.courtText },
  plus: { width: 36, height: 36, borderRadius: 18, backgroundColor: colors.band, alignItems: "center", justifyContent: "center" },
  tileAction: { fontFamily: "display", fontSize: 18, lineHeight: 19, fontWeight: "800", letterSpacing: -0.5, color: colors.ink },
  head: { flexDirection: "row", justifyContent: "space-between", alignItems: "baseline", marginTop: 28 },
  h2: { fontFamily: "display", fontSize: 22, fontWeight: "800", letterSpacing: -0.8, color: colors.ink },
  link: { fontSize: 14, fontWeight: "700", color: colors.courtText },
  alert: { flexDirection: "row", gap: 10, paddingVertical: 13 },
  newDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: colors.clay, marginTop: 7 },
});
