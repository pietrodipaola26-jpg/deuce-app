import { ActivityIndicator, RefreshControl, ScrollView, View } from "react-native";

import { OrganisationRow, pieces } from "@/components/org-pieces";
import { Text } from "@/components/text";
import { colors } from "@/constants/theme";
import { useOrganisations } from "@/lib/organisations";
import { useScreenRefresh } from "@/lib/refresh";
import { useSession } from "@/lib/session";

/**
 * ORGANISATIONS, the website's page (00045): every organisation on Deuce, in
 * the order of Home's Memberships: the ones you asked to join, then the ones
 * you belong to, then the rest. Reached from Home.
 */
export default function Organisations() {
  const { profile } = useSession();
  const list = useOrganisations(profile?.id);
  const pull = useScreenRefresh(list.refetch);

  return (
    <ScrollView
      style={pieces.page}
      contentContainerStyle={pieces.content}
      refreshControl={<RefreshControl {...pull} tintColor={colors.inkFaint} />}
    >
      <Text style={pieces.eyebrow}>Memberships</Text>
      <Text style={pieces.title} accessibilityRole="header">
        Organisations
      </Text>
      <Text style={pieces.lead}>Associations and clubs on Deuce. Ask to join the ones you belong to.</Text>

      {list.isPending ? (
        <ActivityIndicator style={{ marginTop: 40 }} color={colors.inkFaint} />
      ) : list.error ? (
        <Text style={pieces.empty}>{list.error.message}</Text>
      ) : list.data.length === 0 ? (
        <Text style={pieces.empty}>
          No organisations yet. When associations and clubs join Deuce, you can ask to become a member here.
        </Text>
      ) : (
        <View style={pieces.panel}>
          {list.data.map((o, i) => (
            <OrganisationRow key={o.id} organisation={o} first={i === 0} />
          ))}
        </View>
      )}
    </ScrollView>
  );
}
