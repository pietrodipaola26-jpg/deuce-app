import { ActivityIndicator, RefreshControl, ScrollView, StyleSheet, View } from "react-native";

import { pieces } from "@/components/org-pieces";
import { MemberRow } from "@/components/organiser-pieces";
import { StatusChip } from "@/components/status-chip";
import { Text } from "@/components/text";
import { colors } from "@/constants/theme";
import { useOrganiserMembers } from "@/lib/organiser";
import { useScreenRefresh } from "@/lib/refresh";
import { useSession } from "@/lib/session";

/** MEMBERS, the website's /organiser/members (00045): requests, then members. */
export default function OrganiserMembers() {
  const { profile } = useSession();
  const members = useOrganiserMembers(profile?.id);
  const pull = useScreenRefresh(members.refetch);
  const requests = (members.data ?? []).filter((m) => m.status === "requested");
  const current = (members.data ?? []).filter((m) => m.status === "member");

  return (
    <ScrollView style={pieces.page} contentContainerStyle={pieces.content} refreshControl={<RefreshControl {...pull} tintColor={colors.inkFaint} />}>
      <Text style={[pieces.lead, { marginTop: 0 }]}>
        Members see and join your members only games. Players see how many members you have, never who they are.
      </Text>
      {members.isPending ? (
        <ActivityIndicator style={{ marginTop: 30 }} color={colors.inkFaint} />
      ) : (
        <>
          <View style={styles.head}>
            <Text style={pieces.eyebrow}>Asked to join</Text>
            {requests.length > 0 ? <StatusChip label={`${requests.length} waiting`} tone="danger" /> : null}
          </View>
          {requests.length === 0 ? (
            <Text style={[pieces.soft, { marginTop: 4 }]}>No requests waiting.</Text>
          ) : (
            <View style={[pieces.panel, { marginTop: 0 }]}>
              {requests.map((m, i) => (
                <MemberRow key={m.playerId} member={m} first={i === 0} />
              ))}
            </View>
          )}
          <View style={styles.head}>
            <Text style={pieces.eyebrow}>
              {current.length} {current.length === 1 ? "member" : "members"}
            </Text>
            {current.length > 1 ? <Text style={pieces.small}>Newest first</Text> : null}
          </View>
          {current.length === 0 ? (
            <Text style={[pieces.soft, { marginTop: 4 }]}>No members yet.</Text>
          ) : (
            <View style={[pieces.panel, { marginTop: 0 }]}>
              {current.map((m, i) => (
                <MemberRow key={m.playerId} member={m} first={i === 0} />
              ))}
            </View>
          )}
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: 26, marginBottom: 10 },
});
