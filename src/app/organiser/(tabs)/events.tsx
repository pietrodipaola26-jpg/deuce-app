import { router, Tabs } from "expo-router";
import { SymbolView } from "expo-symbols";
import { useState } from "react";
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, StyleSheet, View } from "react-native";

import { pieces } from "@/components/org-pieces";
import { OrganiserEventRow } from "@/components/organiser-pieces";
import { Text } from "@/components/text";
import { Button, Segmented } from "@/components/ui";
import { colors } from "@/constants/theme";
import { useOrganiserEvents } from "@/lib/organiser";
import { useScreenRefresh } from "@/lib/refresh";
import { useSession } from "@/lib/session";

/** MY EVENTS, the website's /organiser/events: active first, then the rest. */
export default function OrganiserEvents() {
  const { profile } = useSession();
  const events = useOrganiserEvents(profile?.id);
  const pull = useScreenRefresh(events.refetch);
  const [tab, setTab] = useState<"active" | "rest">("active");
  const all = events.data ?? [];
  const active = all
    .filter((e) => e.state === "active")
    .sort((a, b) => (a.firstStart ?? "~").localeCompare(b.firstStart ?? "~"));
  const rest = all.filter((e) => e.state !== "active");
  const shown = tab === "active" ? active : rest;

  return (
    <ScrollView style={pieces.page} contentContainerStyle={pieces.content} refreshControl={<RefreshControl {...pull} tintColor={colors.inkFaint} />}>
      <Tabs.Screen
        options={{
          headerRight: () => (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Create event"
              onPress={() => router.push("/organiser/events/new")}
              style={({ pressed }) => [styles.create, pressed && { opacity: 0.8 }]}
            >
              <SymbolView name="plus" size={20} weight="bold" tintColor={colors.ink} />
            </Pressable>
          ),
        }}
      />
      {events.isPending ? (
        <ActivityIndicator style={{ marginTop: 30 }} color={colors.inkFaint} />
      ) : all.length === 0 ? (
        <View style={{ gap: 16 }}>
          <Text style={pieces.empty}>No events yet. An event is a set of up to 15 games, open to all players or for your members only.</Text>
          <Button label="Create event" onPress={() => router.push("/organiser/events/new")} />
        </View>
      ) : (
        <>
          <Segmented
            value={tab}
            onChange={setTab}
            options={[
              { value: "active", label: active.length > 0 ? `Active · ${active.length}` : "Active" },
              { value: "rest", label: "Past and cancelled" },
            ]}
          />
          {shown.length === 0 ? (
            <Text style={pieces.empty}>{tab === "active" ? "Nothing running right now." : "Nothing here yet."}</Text>
          ) : (
            <View style={{ marginTop: 6 }}>
              {shown.map((e) => (
                <OrganiserEventRow key={e.id} event={e} />
              ))}
            </View>
          )}
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  create: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.court, alignItems: "center", justifyContent: "center", marginRight: 16 },
});
