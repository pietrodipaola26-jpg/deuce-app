import { router } from "expo-router";
import { useMemo, useState } from "react";
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, StyleSheet, View } from "react-native";
import { SymbolView } from "expo-symbols";

import { EventSpotlight, EventTile } from "@/components/org-pieces";
import { Text } from "@/components/text";
import { Button, Segmented, text } from "@/components/ui";
import { colors } from "@/constants/theme";
import { useEvents } from "@/lib/events";
import { useOrganisations } from "@/lib/organisations";
import { useScreenRefresh } from "@/lib/refresh";
import { useSession } from "@/lib/session";

type Which = "all" | "mine";

/**
 * EVENTS, the website's page (00047): every active event, newest first. The
 * first one is drawn large on night; the switch narrows the list to the
 * organisations you belong to. A members only event shows its card to
 * everybody; its games open only for the organiser's members.
 */
export default function Events() {
  const { profile } = useSession();
  const events = useEvents(profile?.id);
  const organisations = useOrganisations(profile?.id);
  const [which, setWhich] = useState<Which>("all");
  const pull = useScreenRefresh(events.refetch);

  const mine = useMemo(
    () => new Set((organisations.data ?? []).filter((o) => o.my_status === "member").map((o) => o.id)),
    [organisations.data],
  );
  const list = useMemo(
    () => (events.data ?? []).filter((e) => which === "all" || mine.has(e.organiserId)),
    [events.data, which, mine],
  );
  const [first, ...rest] = list;

  return (
    <ScrollView
      style={styles.page}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl {...pull} tintColor={colors.inkFaint} />}
    >
      <View style={styles.topRow}>
        <View style={{ flex: 1 }}>
          <Segmented<Which>
            options={[
              { value: "all", label: "All events" },
              { value: "mine", label: "My organisations" },
            ]}
            value={which}
            onChange={setWhich}
          />
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Organisations"
          onPress={() => router.push("/organisations")}
          hitSlop={6}
          style={({ pressed }) => [styles.orgs, pressed && { opacity: 0.7 }]}
        >
          <SymbolView name="flag" size={19} weight="semibold" tintColor={colors.ink} />
        </Pressable>
      </View>

      {events.isPending ? (
        <ActivityIndicator style={{ marginTop: 40 }} color={colors.inkFaint} />
      ) : events.error ? (
        <Text style={[text.body, styles.empty]}>{events.error.message}</Text>
      ) : !first ? (
        <View style={styles.emptyBox}>
          <Text style={styles.emptyTitle}>{which === "mine" ? "Nothing from your organisations." : "No events posted yet."}</Text>
          <Text style={[text.body, { textAlign: "center" }]}>
            {which === "mine"
              ? "When an organisation you belong to posts an event, it shows up here first."
              : "Associations and clubs post their events here."}
          </Text>
          {which === "mine" ? (
            <Button variant="outline" label="See the organisations" onPress={() => router.push("/organisations")} />
          ) : null}
          <Button variant="quiet" label="See the games" onPress={() => router.navigate("/games")} />
        </View>
      ) : (
        <>
          <View style={{ marginTop: 18 }}>
            <EventSpotlight event={first} />
          </View>
          {rest.length > 0 ? (
            <>
              <View style={styles.sectionHead}>
                <Text style={styles.h2} accessibilityRole="header">
                  More events
                </Text>
                <Text style={text.small}>
                  {rest.length} {rest.length === 1 ? "event" : "events"}
                </Text>
              </View>
              <View style={{ gap: 10 }}>
                {rest.map((e) => (
                  <EventTile key={e.id} event={e} />
                ))}
              </View>
            </>
          ) : null}
          <Text style={[text.small, { marginTop: 22 }]}>
            Associations and clubs post their events here. Each event&apos;s games have their own day, time and court.
          </Text>
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.paper },
  content: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 120 },
  topRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  orgs: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.rule,
    alignItems: "center",
    justifyContent: "center",
  },
  sectionHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "baseline", marginTop: 26, marginBottom: 12 },
  h2: { fontFamily: "display", fontSize: 22, fontWeight: "800", letterSpacing: -0.8, color: colors.ink },
  empty: { textAlign: "center", marginTop: 40 },
  emptyBox: { alignItems: "stretch", gap: 10, marginTop: 40, paddingHorizontal: 8 },
  emptyTitle: { fontFamily: "display", fontSize: 20, fontWeight: "800", color: colors.ink, textAlign: "center" },
});
