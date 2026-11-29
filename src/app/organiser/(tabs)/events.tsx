import { router } from "expo-router";
import { ActivityIndicator, RefreshControl, ScrollView, View } from "react-native";

import { pieces } from "@/components/org-pieces";
import { OrganiserEventRow } from "@/components/organiser-pieces";
import { Text } from "@/components/text";
import { Button } from "@/components/ui";
import { colors } from "@/constants/theme";
import { useOrganiserEvents } from "@/lib/organiser";
import { useScreenRefresh } from "@/lib/refresh";
import { useSession } from "@/lib/session";

/** MY EVENTS, the website's /organiser/events: active first, then the rest. */
export default function OrganiserEvents() {
  const { profile } = useSession();
  const events = useOrganiserEvents(profile?.id);
  const pull = useScreenRefresh(events.refetch);
  const all = events.data ?? [];
  const active = all.filter((e) => e.state === "active");
  const rest = all.filter((e) => e.state !== "active");

  return (
    <ScrollView style={pieces.page} contentContainerStyle={pieces.content} refreshControl={<RefreshControl {...pull} tintColor={colors.inkFaint} />}>
      <Button label="Create event" onPress={() => router.push("/organiser/events/new")} />
      {events.isPending ? (
        <ActivityIndicator style={{ marginTop: 30 }} color={colors.inkFaint} />
      ) : all.length === 0 ? (
        <Text style={pieces.empty}>No events yet. An event is a set of up to 15 games, open to all players or for your members only.</Text>
      ) : (
        <View>
          {active.length > 0 ? <Text style={[pieces.eyebrow, { marginTop: 24 }]}>Active</Text> : null}
          {active.map((e) => <OrganiserEventRow key={e.id} event={e} />)}
          {rest.length > 0 ? <Text style={[pieces.eyebrow, { marginTop: 24 }]}>Past and cancelled</Text> : null}
          {rest.map((e) => <OrganiserEventRow key={e.id} event={e} />)}
        </View>
      )}
    </ScrollView>
  );
}
