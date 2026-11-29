import { Stack, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, Alert, RefreshControl, ScrollView, StyleSheet, View } from "react-native";

import { Avatar } from "@/components/avatar";
import { MembershipChip, pieces } from "@/components/org-pieces";
import { Text } from "@/components/text";
import { Button, FormError } from "@/components/ui";
import { colors } from "@/constants/theme";
import { ApiError } from "@/lib/api";
import { membershipStatus, useMembership, useOrganisation } from "@/lib/organisations";
import { useScreenRefresh } from "@/lib/refresh";

/**
 * AN ORGANISATION'S PROFILE, the website's page (00045): name, acronym, bio,
 * and what it has done. "Hosted" counts games that were played. Players see how
 * many members it has, never who they are. The one control: ask to join,
 * withdraw the request, or leave (which asks once more).
 */
export default function Organisation() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const org = useOrganisation(id);
  const membership = useMembership(id);
  const pull = useScreenRefresh(org.refetch);
  const [error, setError] = useState<string | null>(null);

  if (org.isPending) return <ActivityIndicator style={{ marginTop: 60 }} color={colors.inkFaint} />;
  const o = org.data;
  if (!o) {
    return (
      <View style={{ padding: 24 }}>
        <Text style={pieces.soft}>{org.error ? org.error.message : "This organisation is not on Deuce any more."}</Text>
      </View>
    );
  }
  const status = membershipStatus(o.my_status);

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

  const stats = [
    { label: "Members", value: o.members },
    { label: "Events hosted", value: o.events_hosted },
    { label: "Games hosted", value: o.games_hosted },
    { label: "Tennis games", value: o.tennis_games },
    { label: "Padel games", value: o.padel_games },
  ];

  return (
    <ScrollView
      style={pieces.page}
      contentContainerStyle={pieces.content}
      refreshControl={<RefreshControl {...pull} tintColor={colors.inkFaint} />}
    >
      <Stack.Screen options={{ title: "" }} />
      <View style={pieces.cardHead}>
        <Avatar person={{ first_name: o.name, last_name: null, tint: o.tint, label: o.acronym }} size={64} />
        <View style={{ flex: 1 }}>
          <Text style={pieces.eyebrow}>Organisation</Text>
          <Text style={[pieces.title, { fontSize: 24, marginTop: 4 }]} accessibilityRole="header">
            {o.name}
          </Text>
        </View>
      </View>
      <View style={{ marginTop: 12 }}>
        <MembershipChip status={status} />
      </View>

      {o.bio ? <Text style={[pieces.lead, { marginTop: 20 }]}>{o.bio}</Text> : null}

      <View style={[pieces.card, styles.stats]}>
        {stats.map((s) => (
          <View key={s.label} style={styles.stat}>
            <Text style={pieces.small}>{s.label}</Text>
            <Text style={styles.value}>{s.value}</Text>
          </View>
        ))}
        <Text style={[pieces.small, { width: "100%" }]}>Hosted counts games that were played.</Text>
      </View>

      <View style={{ marginTop: 24, gap: 10 }}>
        <FormError message={error} />
        {status === null ? (
          <>
            <Button label="Ask to join" onPress={() => run(true)} pending={membership.isPending} />
            <Text style={pieces.small}>Your membership will be shown on your profile. {o.name} sees your name once you ask.</Text>
          </>
        ) : status === "requested" ? (
          <>
            <Text style={pieces.soft}>You asked to join. {o.name} will accept or decline.</Text>
            <Button variant="quiet" label="Withdraw request" onPress={() => run(false)} pending={membership.isPending} />
          </>
        ) : (
          <Button variant="quiet" label={`Leave ${o.name}`} onPress={leave} pending={membership.isPending} />
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  stats: { flexDirection: "row", flexWrap: "wrap", gap: 18, marginTop: 24 },
  stat: { width: "44%" },
  value: { marginTop: 4, fontSize: 24, fontWeight: "600", color: colors.ink },
});
