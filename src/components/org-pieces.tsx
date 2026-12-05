import { Link } from "expo-router";
import { Pressable, StyleSheet, View } from "react-native";

import { Avatar, TINTS } from "@/components/avatar";
import { StatusChip, type ChipTone } from "@/components/status-chip";
import { Text } from "@/components/text";
import { colors, lift } from "@/constants/theme";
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

/**
 * An organisation's acronym on a rounded square: its own tint, or acid green
 * on night when it is one of yours. Spoken as the organisation's name.
 */
export function Mono({
  name,
  acronym,
  tint,
  size = 52,
  lit,
}: {
  name: string;
  acronym: string;
  tint: number;
  size?: number;
  lit?: boolean;
}) {
  const letters = acronym.length;
  const fontSize = size * (letters <= 2 ? 0.36 : letters === 3 ? 0.32 : letters === 4 ? 0.26 : 0.22);
  return (
    <View
      accessible
      accessibilityLabel={name}
      style={[
        disc.mono,
        {
          width: size,
          height: size,
          borderRadius: size * 0.33,
          backgroundColor: lit ? colors.court : TINTS[tint % TINTS.length],
        },
      ]}
    >
      <Text style={[disc.monoText, { fontSize }]} allowFontScaling={false}>
        {acronym}
      </Text>
    </View>
  );
}

/** How full an event is, as a bar: ink, clay when three or fewer places are left, lime on night. */
export function PlacesBar({ taken, total, night, height = 5 }: { taken: number; total: number; night?: boolean; height?: number }) {
  const share = total > 0 ? Math.min(1, Math.max(0, taken / total)) : 0;
  const left = total - taken;
  return (
    <View style={[disc.bar, { height, borderRadius: height / 2 }, night && { backgroundColor: colors.bandLine }]}>
      <View
        style={{
          width: `${share * 100}%`,
          height: "100%",
          borderRadius: height / 2,
          backgroundColor: night ? colors.court : left > 0 && left <= 3 ? colors.clay : colors.ink,
        }}
      />
    </View>
  );
}

/** The one tag an event's card carries: members only, full, a few left, or how many are left. */
export function eventTag(e: { visibility: "open" | "members"; canSee: boolean; spotsLeft: number }): { label: string; tone: ChipTone } {
  if (e.visibility === "members" && !e.canSee) return { label: "Members only", tone: "plain" };
  if (e.spotsLeft === 0) return { label: "Full", tone: "plain" };
  if (e.spotsLeft <= 3) return { label: `${e.spotsLeft} left`, tone: "danger" };
  return { label: `${e.spotsLeft} places left`, tone: "accent" };
}

/**
 * The next event, large, on night: the events screen's top card. Events have
 * no date of their own (each game has one), so it shows who runs it and how
 * full it is.
 */
export function EventSpotlight({ event: e }: { event: EventCardData }) {
  const taken = e.spotsTotal - e.spotsLeft;
  return (
    <Link href={{ pathname: "/events/[id]", params: { id: e.id } }} asChild>
      <Pressable accessibilityRole="link">
        <View style={disc.night}>
          <View style={disc.ball} />
          <View style={disc.tags}>
            <StatusChip label={sportsLabel(e.sports)} tone="live" />
            <Text style={disc.darkTag}>{e.visibility === "members" ? "Members only" : "Open to all"}</Text>
          </View>
          <Text style={disc.nightTitle} numberOfLines={2}>
            {e.title ?? e.organiserName}
          </Text>
          <Text style={disc.nightSoft} numberOfLines={1}>
            {e.title ? e.organiserName : "An event on Deuce"}
          </Text>
          <Text style={disc.nightBody} numberOfLines={2}>
            {e.description}
          </Text>
          <View style={disc.nightBar}>
            <View style={{ flex: 1 }}>
              <PlacesBar taken={taken} total={e.spotsTotal} night />
            </View>
            <Text style={disc.nightCount}>
              {taken} of {e.spotsTotal}
            </Text>
          </View>
        </View>
      </Pressable>
    </Link>
  );
}

/** An event in a list: the organiser's square, the title, who runs it, how full it is. */
export function EventTile({ event: e }: { event: EventCardData }) {
  const tag = eventTag(e);
  return (
    <Link href={{ pathname: "/events/[id]", params: { id: e.id } }} asChild>
      <Pressable accessibilityRole="link">
        <View style={disc.tile}>
          <Mono name={e.organiserName} acronym={e.acronym} tint={e.tint} size={58} />
          <View style={{ flex: 1, minWidth: 0 }}>
            <View style={disc.tileHead}>
              <Text style={disc.tileTitle} numberOfLines={1}>
                {e.title ?? e.organiserName}
              </Text>
              <StatusChip label={tag.label} tone={tag.tone} />
            </View>
            <Text style={disc.small} numberOfLines={1}>
              {sportsLabel(e.sports)} · {e.organiserName}
            </Text>
            <View style={{ marginTop: 8 }}>
              <PlacesBar taken={e.spotsTotal - e.spotsLeft} total={e.spotsTotal} />
            </View>
          </View>
        </View>
      </Pressable>
    </Link>
  );
}

/** An organisation in the list: night when you belong to it, white otherwise. */
export function OrganisationCard({
  organisation: o,
}: {
  organisation: {
    id: string;
    name: string;
    acronym: string;
    tint: number;
    members: number;
    my_status: string | null;
  };
}) {
  const member = o.my_status === "member";
  return (
    <Link href={{ pathname: "/organisations/[id]", params: { id: o.id } }} asChild>
      <Pressable accessibilityRole="link">
        <View style={[disc.org, member && disc.orgMine]}>
          <Mono name={o.name} acronym={o.acronym} tint={o.tint} lit={member} />
          <View style={{ flex: 1, minWidth: 0, gap: 3 }}>
            <Text style={[disc.orgTitle, member && { color: colors.onBand }]} numberOfLines={2}>
              {o.name}
            </Text>
            <Text style={[disc.small, member && { color: colors.onBandSoft }]}>
              {o.members} {o.members === 1 ? "member" : "members"}
            </Text>
            {member ? (
              <View style={{ marginTop: 7 }}>
                <StatusChip label="Member" tone="live" />
              </View>
            ) : o.my_status === "requested" ? (
              <View style={{ marginTop: 7 }}>
                <StatusChip label="Requested" tone="warn" />
              </View>
            ) : null}
          </View>
        </View>
      </Pressable>
    </Link>
  );
}

const disc = StyleSheet.create({
  mono: { alignItems: "center", justifyContent: "center", flexShrink: 0 },
  monoText: {
    fontFamily: "display",
    fontWeight: "800",
    letterSpacing: -0.5,
    color: colors.ink,
  },
  bar: { backgroundColor: colors.chip, overflow: "hidden" },
  night: {
    backgroundColor: colors.band,
    borderRadius: 28,
    padding: 20,
    overflow: "hidden",
  },
  ball: {
    position: "absolute",
    right: -66,
    bottom: -72,
    width: 180,
    height: 180,
    borderRadius: 90,
    backgroundColor: colors.court,
  },
  tags: { flexDirection: "row", gap: 8, alignItems: "center" },
  darkTag: {
    fontSize: 12,
    fontWeight: "700",
    color: colors.onBandSoft,
    backgroundColor: colors.bandRaised,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
    overflow: "hidden",
  },
  nightTitle: {
    marginTop: 18,
    maxWidth: "80%",
    fontFamily: "display",
    fontSize: 34,
    lineHeight: 34,
    fontWeight: "800",
    letterSpacing: -1.6,
    color: colors.onBand,
  },
  nightSoft: {
    marginTop: 8,
    fontSize: 14,
    fontWeight: "600",
    color: colors.court,
  },
  nightBody: {
    marginTop: 8,
    maxWidth: "72%",
    fontSize: 14,
    lineHeight: 20,
    fontWeight: "500",
    color: colors.onBandSoft,
  },
  nightBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginTop: 16,
    maxWidth: 210,
  },
  nightCount: { fontSize: 12, fontWeight: "700", color: colors.onBand },
  tile: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    backgroundColor: colors.surface,
    borderRadius: 22,
    padding: 14,
    ...lift,
  },
  tileHead: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  tileTitle: {
    flexShrink: 1,
    fontFamily: "display",
    fontSize: 16,
    fontWeight: "800",
    letterSpacing: -0.3,
    color: colors.ink,
  },
  small: {
    marginTop: 3,
    fontSize: 13,
    fontWeight: "500",
    color: colors.inkFaint,
  },
  org: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 14,
    backgroundColor: colors.surface,
    borderRadius: 24,
    padding: 16,
    ...lift,
  },
  orgMine: { backgroundColor: colors.band },
  orgTitle: {
    fontFamily: "display",
    fontSize: 17,
    fontWeight: "800",
    letterSpacing: -0.3,
    color: colors.ink,
  },
});

/** The organiser's screens' shared styles, in the Floodlight look (R6). */
export const pieces = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.paper },
  content: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 120 },
  eyebrow: { fontSize: 11, lineHeight: 14, fontWeight: "700", letterSpacing: 1.5, textTransform: "uppercase", color: colors.inkFaint },
  title: { marginTop: 8, fontFamily: "display", fontSize: 32, lineHeight: 34, fontWeight: "800", letterSpacing: -1.3, color: colors.ink },
  lead: { marginTop: 10, fontSize: 16, lineHeight: 23, fontWeight: "500", color: colors.inkSoft },
  heading: { marginTop: 28, fontFamily: "display", fontSize: 22, fontWeight: "800", letterSpacing: -0.8, color: colors.ink },
  panel: { marginTop: 12, backgroundColor: colors.surface, borderRadius: 22, paddingHorizontal: 16, ...lift },
  card: { marginTop: 12, backgroundColor: colors.surface, borderRadius: 22, padding: 16, gap: 12, ...lift },
  cardHead: { flexDirection: "row", alignItems: "center", gap: 12 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  orgRow: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 13 },
  rule: { borderTopWidth: 1, borderTopColor: colors.line },
  orgName: { fontSize: 15, fontWeight: "700", color: colors.ink },
  small: { fontSize: 13, lineHeight: 18, fontWeight: "500", color: colors.inkFaint, marginTop: 2 },
  soft: { fontSize: 14, lineHeight: 20, fontWeight: "500", color: colors.inkSoft },
  empty: { marginTop: 24, fontSize: 15, lineHeight: 22, fontWeight: "500", color: colors.inkSoft },
});
