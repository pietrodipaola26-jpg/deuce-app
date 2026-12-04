import { Link } from "expo-router";
import { Pressable, StyleSheet, View } from "react-native";

import { Avatar } from "@/components/avatar";
import { StatusChip } from "@/components/status-chip";
import { Text } from "@/components/text";
import { colors } from "@/constants/theme";
import { sportsLabel, type EventCardData } from "@/lib/events";
import type { MembershipStatus } from "@/lib/organisations";

/** Requested or Member, as on the website; nothing for the rest. */
export function MembershipChip({ status }: { status: MembershipStatus }) {
  if (status === "member") return <StatusChip label="Member" tone="accent" />;
  if (status === "requested") return <StatusChip label="Requested" tone="warn" />;
  return null;
}

/** One organisation in a list: acronym avatar, name, members, and your status. */
export function OrganisationRow({
  organisation: o,
  first,
}: {
  organisation: { id: string; name: string; acronym: string; tint: number; members: number; my_status: string | null };
  first?: boolean;
}) {
  return (
    <Link href={{ pathname: "/organisations/[id]", params: { id: o.id } }} asChild>
      <Pressable accessibilityRole="link">
        <View style={[pieces.orgRow, !first && pieces.rule]}>
          <Avatar person={{ first_name: o.name, last_name: null, tint: o.tint, label: o.acronym }} size={38} />
          <View style={{ flex: 1 }}>
            <Text style={pieces.orgName} numberOfLines={1}>
              {o.name}
            </Text>
            <Text style={pieces.small}>
              {o.members} {o.members === 1 ? "member" : "members"}
            </Text>
          </View>
          <MembershipChip status={o.my_status === "member" || o.my_status === "requested" ? o.my_status : null} />
        </View>
      </Pressable>
    </Link>
  );
}

/**
 * An event's card, as the website draws it: the organisation in bold, the
 * event's own title under it, the sports, places free of places in all, and the
 * description. No date and no venue: those belong to each game.
 */
export function EventCard({ event: e }: { event: EventCardData }) {
  return (
    <Link href={{ pathname: "/events/[id]", params: { id: e.id } }} asChild>
      <Pressable accessibilityRole="link">
        <View style={pieces.card}>
          <View style={pieces.cardHead}>
            <Avatar person={{ first_name: e.organiserName, last_name: null, tint: e.tint, label: e.acronym }} size={40} />
            <View style={{ flex: 1 }}>
              <Text style={pieces.orgName} numberOfLines={1}>
                {e.organiserName}
              </Text>
              {e.title ? (
                <Text style={pieces.soft} numberOfLines={1}>
                  {e.title}
                </Text>
              ) : null}
            </View>
          </View>
          <View style={pieces.chips}>
            <StatusChip label={sportsLabel(e.sports)} />
            <StatusChip label={`${e.spotsLeft} / ${e.spotsTotal} places free`} tone={e.spotsLeft > 0 ? "live" : "plain"} />
            {e.visibility === "members" ? <StatusChip label="Members only" tone="accent" /> : null}
          </View>
          <Text style={pieces.soft} numberOfLines={3}>
            {e.description}
          </Text>
        </View>
      </Pressable>
    </Link>
  );
}

export const pieces = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.paper },
  content: { padding: 16, paddingBottom: 48 },
  eyebrow: { fontSize: 13, fontWeight: "700", letterSpacing: 0.5, color: colors.inkFaint, textTransform: "uppercase" },
  title: { marginTop: 8, fontFamily: "display", fontSize: 28, fontWeight: "700", letterSpacing: -0.5, color: colors.ink },
  lead: { marginTop: 10, fontSize: 15, lineHeight: 22, color: colors.inkSoft },
  heading: { marginTop: 28, fontFamily: "display", fontSize: 18, fontWeight: "700", color: colors.ink },
  panel: { marginTop: 16, backgroundColor: colors.surface, borderRadius: 16, borderWidth: 1, borderColor: colors.line, paddingHorizontal: 16 },
  card: { marginTop: 12, backgroundColor: colors.surface, borderRadius: 16, borderWidth: 1, borderColor: colors.line, padding: 16, gap: 12 },
  cardHead: { flexDirection: "row", alignItems: "center", gap: 12 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  orgRow: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 12 },
  rule: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.line },
  orgName: { fontSize: 15, fontWeight: "600", color: colors.ink },
  small: { fontSize: 12, color: colors.inkFaint, marginTop: 2 },
  soft: { fontSize: 14, lineHeight: 20, color: colors.inkSoft },
  empty: { marginTop: 24, fontSize: 15, lineHeight: 22, color: colors.inkSoft },
});
