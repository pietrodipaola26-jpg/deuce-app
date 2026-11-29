import { ActivityIndicator, RefreshControl, ScrollView, View } from "react-native";

import { pieces } from "@/components/org-pieces";
import { MemberRow } from "@/components/organiser-pieces";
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
      <Text style={pieces.lead}>
        Members see and join your members only games. Players see how many members you have, never who they are.
      </Text>
      {members.isPending ? (
        <ActivityIndicator style={{ marginTop: 30 }} color={colors.inkFaint} />
      ) : (
        <>
          <Text style={[pieces.eyebrow, { marginTop: 24 }]}>Requests ({requests.length})</Text>
          {requests.length === 0 ? (
            <Text style={[pieces.soft, { marginTop: 8 }]}>No requests waiting.</Text>
          ) : (
            <View style={pieces.panel}>{requests.map((m, i) => <MemberRow key={m.playerId} member={m} first={i === 0} />)}</View>
          )}
          <Text style={[pieces.eyebrow, { marginTop: 24 }]}>Members ({current.length})</Text>
          {current.length === 0 ? (
            <Text style={[pieces.soft, { marginTop: 8 }]}>No members yet.</Text>
          ) : (
            <View style={pieces.panel}>{current.map((m, i) => <MemberRow key={m.playerId} member={m} first={i === 0} />)}</View>
          )}
        </>
      )}
    </ScrollView>
  );
}
