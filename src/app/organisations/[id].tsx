import { Stack, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, Alert, RefreshControl, ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { SymbolView } from "expo-symbols";

import { EventTile, MembershipChip, Mono } from "@/components/org-pieces";
import { Text } from "@/components/text";
import { Button, FormError, text } from "@/components/ui";
import { colors, lift } from "@/constants/theme";
import { ApiError } from "@/lib/api";
import { useEvents } from "@/lib/events";
import { membershipStatus, useMembership, useOrganisation } from "@/lib/organisations";
import { useScreenRefresh } from "@/lib/refresh";
import { useSession } from "@/lib/session";

/**
 * AN ORGANISATION'S PROFILE, the website's page (00045): name, acronym, bio,
 * what it has done, and its events. "Hosted" counts games that were played.
 * Players see how many members it has, never who they are. The one control,
 * at the foot: ask to join, withdraw the request, or leave (which asks once more).
 */
export default function Organisation() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { profile } = useSession();
  const insets = useSafeAreaInsets();
  const org = useOrganisation(id);
  const events = useEvents(profile?.id);
  const membership = useMembership(id);
  const pull = useScreenRefresh(org.refetch);
  const [error, setError] = useState<string | null>(null);

  if (org.isPending) return <ActivityIndicator style={{ marginTop: 60 }} color={colors.inkFaint} />;
  const o = org.data;
  if (!o) {
    return (
      <View style={{ padding: 24 }}>
        <Text style={text.body}>{org.error ? org.error.message : "This organisation is not on Deuce any more."}</Text>
      </View>
    );
  }
  const status = membershipStatus(o.my_status);
  const theirs = (events.data ?? []).filter((e) => e.organiserId === o.id);

  function run(join: boolean) {
    setError(null);
    membership.mutate(join, {
      onError: (e) => setError(e instanceof ApiError ? e.message : "We could not do that just now."),
    });
  }

  function leave() {
    Alert.alert(
      `Leave ${o!.name}?`,
      "You will also leave its members only games still to come. To come back you will have to ask again.",
      [
        { text: "Stay a member", style: "cancel" },
        { text: "Leave", style: "destructive", onPress: () => run(false) },
      ],
    );
  }

  return (
    <View style={styles.page}>
      <Stack.Screen options={{ title: "" }} />
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl {...pull} tintColor={colors.inkFaint} />}
      >
        <Mono name={o.name} acronym={o.acronym} tint={o.tint} size={84} lit={status === "member"} />
        <Text style={[text.h1, { marginTop: 18 }]} accessibilityRole="header">
          {o.name}
        </Text>
        <View style={{ marginTop: 10 }}>
          <MembershipChip status={status} />
        </View>
        {o.bio ? <Text style={[text.body, { marginTop: 12 }]}>{o.bio}</Text> : null}

        <View style={styles.stats}>
          <Stat value={o.members} label={o.members === 1 ? "member" : "members"} />
          <Stat value={o.events_hosted} label={o.events_hosted === 1 ? "event hosted" : "events hosted"} />
          <Stat value={o.games_hosted} label={o.games_hosted === 1 ? "game hosted" : "games hosted"} />
        </View>
        <Text style={[text.small, { marginTop: 8, marginHorizontal: 4 }]}>
          {o.tennis_games} tennis and {o.padel_games} padel {o.tennis_games + o.padel_games === 1 ? "game" : "games"}.
          Hosted counts games that were played.
        </Text>

        <View style={styles.sectionHead}>
          <Text style={styles.h2} accessibilityRole="header">
            Events
          </Text>
          <Text style={text.small}>
            {theirs.length} {theirs.length === 1 ? "event" : "events"}
          </Text>
        </View>
        {events.isPending ? (
          <ActivityIndicator color={colors.inkFaint} />
        ) : theirs.length === 0 ? (
          <Text style={text.body}>Nothing posted right now.</Text>
        ) : (
          <View style={{ gap: 10 }}>
            {theirs.map((e) => (
              <EventTile key={e.id} event={e} />
            ))}
          </View>
        )}

        {status === "requested" ? (
          <View style={styles.note}>
            <SymbolView name="info.circle" size={18} tintColor={colors.courtText} />
            <Text style={[text.small, { flex: 1, color: colors.inkSoft }]}>
              You asked to join. {o.name} will accept or decline, and you get an alert when they answer.
            </Text>
          </View>
        ) : status === null ? (
          <View style={styles.note}>
            <SymbolView name="info.circle" size={18} tintColor={colors.courtText} />
            <Text style={[text.small, { flex: 1, color: colors.inkSoft }]}>
              Your membership will be shown on your profile. {o.name} sees your name once you ask.
            </Text>
          </View>
        ) : null}
      </ScrollView>

      <View style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, 12) }]}>
        <FormError message={error} />
        {status === null ? (
          <Button label="Ask to join" onPress={() => run(true)} pending={membership.isPending} />
        ) : status === "requested" ? (
          <Button variant="outline" label="Withdraw request" onPress={() => run(false)} pending={membership.isPending} />
        ) : (
          <Button variant="outline" label={`Leave ${o.name}`} onPress={leave} pending={membership.isPending} />
        )}
      </View>
    </View>
  );
}

function Stat({ value, label }: { value: number; label: string }) {
  return (
    <View style={styles.stat}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.paper },
  content: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 32 },
  stats: { flexDirection: "row", marginTop: 20, backgroundColor: colors.surface, borderRadius: 22, paddingVertical: 16, ...lift },
  stat: { flex: 1, alignItems: "center" },
  statValue: { fontFamily: "display", fontSize: 26, fontWeight: "800", letterSpacing: -1, color: colors.ink },
  statLabel: { marginTop: 2, fontSize: 12, fontWeight: "600", color: colors.inkFaint },
  sectionHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "baseline", marginTop: 28, marginBottom: 12 },
  h2: { fontFamily: "display", fontSize: 22, fontWeight: "800", letterSpacing: -0.8, color: colors.ink },
  note: { flexDirection: "row", gap: 10, alignItems: "flex-start", marginTop: 18, padding: 14, borderRadius: 18, backgroundColor: colors.chip },
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 20,
    paddingTop: 14,
    gap: 8,
    ...lift,
    shadowOffset: { width: 0, height: -6 },
  },
});
