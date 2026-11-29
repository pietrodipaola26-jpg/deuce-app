import { router } from "expo-router";
import { useCallback } from "react";
import { ActivityIndicator, RefreshControl, ScrollView, View } from "react-native";

import { pieces } from "@/components/org-pieces";
import { MemberRow, OrganiserEventRow } from "@/components/organiser-pieces";
import { Text } from "@/components/text";
import { Button } from "@/components/ui";
import { colors } from "@/constants/theme";
import { useAlerts } from "@/lib/alerts";
import { formatAgo } from "@/lib/format";
import { useMyOrganisation, useOrganiserEvents, useOrganiserMembers } from "@/lib/organiser";
import { useScreenRefresh } from "@/lib/refresh";
import { useSession } from "@/lib/session";

const EVENTS = 3;
const MEMBERS = 4;

/**
 * THE ORGANISER'S HOME, the website's /organiser (00043): Create event,
 * upcoming and past events, then Alerts and Members, requests first,
 * answerable from here.
 */
export default function OrganiserHome() {
  const { profile } = useSession();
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
  const upcoming = (events.data ?? []).filter((e) => e.state === "active");
  const past = (events.data ?? []).filter((e) => e.state !== "active");

  return (
    <ScrollView style={pieces.page} contentContainerStyle={pieces.content} refreshControl={<RefreshControl {...pull} tintColor={colors.inkFaint} />}>
      <Text style={pieces.title} accessibilityRole="header">
        {org.data?.name ?? " "}
      </Text>
      <View style={{ marginTop: 16 }}>
        <Button label="Create event" onPress={() => router.push("/organiser/events/new")} />
      </View>

      <Text style={[pieces.eyebrow, { marginTop: 28 }]}>Upcoming events</Text>
      {events.isPending ? (
        <ActivityIndicator style={{ marginTop: 16 }} color={colors.inkFaint} />
      ) : upcoming.length === 0 ? (
        <Text style={[pieces.soft, { marginTop: 8 }]}>No events posted.</Text>
      ) : (
        upcoming.slice(0, EVENTS).map((e) => <OrganiserEventRow key={e.id} event={e} />)
      )}

      <Text style={[pieces.eyebrow, { marginTop: 28 }]}>Past events</Text>
      {past.length === 0 ? (
        <Text style={[pieces.soft, { marginTop: 8 }]}>Your past events will appear here.</Text>
      ) : (
        past.slice(0, EVENTS).map((e) => <OrganiserEventRow key={e.id} event={e} />)
      )}
      <Button variant="quiet" label="My events" onPress={() => router.navigate("/organiser/events")} />

      <View style={[pieces.card, { marginTop: 20 }]}>
        <Text style={pieces.eyebrow}>Alerts</Text>
        {(alerts.data ?? []).length === 0 ? (
          <Text style={pieces.soft}>No alerts yet.</Text>
        ) : (
          (alerts.data ?? []).slice(0, 3).map((a) => (
            <View key={a.id}>
              <Text style={[pieces.soft, !a.read_at && { color: colors.ink, fontWeight: "600" }]}>{a.body}</Text>
              <Text style={pieces.small}>{formatAgo(a.created_at)}</Text>
            </View>
          ))
        )}
        <Button variant="quiet" label="All alerts" onPress={() => router.navigate("/organiser/alerts")} />
      </View>

      <View style={[pieces.card, { marginTop: 12 }]}>
        <Text style={pieces.eyebrow}>Members</Text>
        {(members.data ?? []).length === 0 ? (
          <Text style={pieces.soft}>No members yet. When a player asks to join, the request appears here.</Text>
        ) : (
          (members.data ?? []).slice(0, MEMBERS).map((m, i) => <MemberRow key={m.playerId} member={m} first={i === 0} />)
        )}
        <Button variant="quiet" label="Members" onPress={() => router.navigate("/organiser/members")} />
      </View>
    </ScrollView>
  );
}
