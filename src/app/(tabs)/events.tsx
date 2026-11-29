import { router } from "expo-router";
import { ActivityIndicator, RefreshControl, ScrollView } from "react-native";

import { EventCard, pieces } from "@/components/org-pieces";
import { Text } from "@/components/text";
import { Button } from "@/components/ui";
import { colors } from "@/constants/theme";
import { useEvents } from "@/lib/events";
import { useScreenRefresh } from "@/lib/refresh";
import { useSession } from "@/lib/session";

/**
 * EVENTS, the website's page (00047): every active event as a card, newest
 * first, with no filters. A members only event shows its card to everybody;
 * its games open only for the organiser's members.
 */
export default function Events() {
  const { profile } = useSession();
  const events = useEvents(profile?.id);
  const pull = useScreenRefresh(events.refetch);

  return (
    <ScrollView
      style={pieces.page}
      contentContainerStyle={pieces.content}
      refreshControl={<RefreshControl {...pull} tintColor={colors.inkFaint} />}
    >
      <Text style={pieces.lead}>Associations and clubs post their events here.</Text>
      {events.isPending ? (
        <ActivityIndicator style={{ marginTop: 40 }} color={colors.inkFaint} />
      ) : events.error ? (
        <Text style={pieces.empty}>{events.error.message}</Text>
      ) : events.data.length === 0 ? (
        <>
          <Text style={pieces.empty}>No events posted yet.</Text>
          <Button variant="quiet" label="See the games" onPress={() => router.navigate("/games")} />
        </>
      ) : (
        events.data.map((e) => <EventCard key={e.id} event={e} />)
      )}
    </ScrollView>
  );
}
