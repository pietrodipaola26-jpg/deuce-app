import { Stack } from "expo-router";
import { ActivityIndicator, RefreshControl, ScrollView, StyleSheet, View } from "react-native";

import { OrganisationCard } from "@/components/org-pieces";
import { Text } from "@/components/text";
import { text } from "@/components/ui";
import { colors } from "@/constants/theme";
import { useOrganisations } from "@/lib/organisations";
import { useScreenRefresh } from "@/lib/refresh";
import { useSession } from "@/lib/session";

/**
 * ORGANISATIONS, the website's page (00045): every organisation on Deuce. The
 * ones you belong to come first, on night; then the rest, with the ones you
 * asked to join marked. Reached from Home and from Events.
 */
export default function Organisations() {
  const { profile } = useSession();
  const list = useOrganisations(profile?.id);
  const pull = useScreenRefresh(list.refetch);

  const all = list.data ?? [];
  const yours = all.filter((o) => o.my_status === "member");
  const others = all.filter((o) => o.my_status !== "member");

  return (
    <ScrollView
      style={styles.page}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl {...pull} tintColor={colors.inkFaint} />}
    >
      <Stack.Screen options={{ title: "" }} />
      <Text style={text.h1} accessibilityRole="header">
        Organisations
      </Text>
      <Text style={[text.body, { marginTop: 8 }]}>
        Associations and clubs on Deuce. Ask to join the ones you belong to: members get their members only events.
      </Text>

      {list.isPending ? (
        <ActivityIndicator style={{ marginTop: 40 }} color={colors.inkFaint} />
      ) : list.error ? (
        <Text style={[text.body, { marginTop: 24 }]}>{list.error.message}</Text>
      ) : all.length === 0 ? (
        <Text style={[text.body, { marginTop: 24 }]}>
          No organisations yet. When associations and clubs join Deuce, you can ask to become a member here.
        </Text>
      ) : (
        <>
          {yours.length > 0 ? (
            <>
              <Text style={styles.eyebrow}>Yours</Text>
              <View style={styles.list}>
                {yours.map((o) => (
                  <OrganisationCard key={o.id} organisation={o} />
                ))}
              </View>
            </>
          ) : null}
          {others.length > 0 ? (
            <>
              <Text style={styles.eyebrow}>{yours.length > 0 ? "More at Bocconi" : "At Bocconi"}</Text>
              <View style={styles.list}>
                {others.map((o) => (
                  <OrganisationCard key={o.id} organisation={o} />
                ))}
              </View>
            </>
          ) : null}
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.paper },
  content: { paddingHorizontal: 20, paddingTop: 6, paddingBottom: 48 },
  eyebrow: { ...text.eyebrow, marginTop: 26, marginBottom: 10 },
  list: { gap: 10 },
});
