import { StyleSheet, View } from "react-native";

import { Text } from "@/components/text";
import { colors } from "@/constants/theme";
import { playerName } from "@/lib/format";

/**
 * An avatar is initials on a stable tint, as on the website
 * (Deuce-repo/src/components/player/avatar.tsx). No photographs, anywhere:
 * trust comes from a verified mailbox and a record of turning up.
 */
export const TINTS = ["#E4EAFF", "#E8F0E4", "#FBE9E1", "#E6F1F0", "#EFE8F6", "#FCF0DC", "#E3F0F6", "#F5E7EC"] as const;

export type AvatarPerson = {
  first_name: string | null;
  last_name: string | null;
  tint: number;
  /** Drawn instead of initials: an organiser's acronym, up to 5 letters. */
  label?: string;
};

/** Smaller type the more letters there are, so an acronym of 5 still fits. */
const scale = (letters: number) => (letters <= 2 ? 0.34 : letters === 3 ? 0.28 : letters === 4 ? 0.24 : 0.2);

const initials = (p: AvatarPerson) =>
  `${p.first_name?.trim()[0]?.toUpperCase() ?? "?"}${p.last_name?.trim()[0]?.toUpperCase() ?? ""}`;

export function Avatar({ person, size = 36, ring }: { person: AvatarPerson; size?: number; ring?: boolean }) {
  const fontSize = person.label ? Math.max(8, size * scale(person.label.length)) : Math.max(10, size * 0.34);
  return (
    <View
      accessible
      accessibilityLabel={playerName(person)}
      style={[
        styles.round,
        { width: size, height: size, borderRadius: size / 2, backgroundColor: TINTS[person.tint % TINTS.length] },
        ring && styles.ring,
      ]}
    >
      <Text style={[styles.initials, { fontSize }]} allowFontScaling={false}>
        {person.label ?? initials(person)}
      </Text>
    </View>
  );
}

/**
 * Overlapping avatars, plus the empty seats still to fill: three faces and a
 * dashed circle says "there is a place for you".
 */
export function AvatarStack({ people, spots, size = 30 }: { people: AvatarPerson[]; spots: number; size?: number }) {
  const empty = Math.max(0, spots - people.length);
  const overlap = (i: number) => ({ marginLeft: i === 0 ? 0 : -size * 0.28 });
  return (
    <View style={styles.stack}>
      {people.map((p, i) => (
        <View key={i} style={overlap(i)}>
          <Avatar person={p} size={size} ring />
        </View>
      ))}
      {Array.from({ length: empty }, (_, i) => (
        <View
          key={`empty-${i}`}
          style={[styles.empty, { width: size, height: size, borderRadius: size / 2 }, overlap(people.length + i)]}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  round: { alignItems: "center", justifyContent: "center" },
  ring: { borderWidth: 2, borderColor: colors.surface },
  initials: { fontFamily: "display", fontWeight: "500", color: colors.ink },
  stack: { flexDirection: "row", alignItems: "center" },
  empty: { borderWidth: 1, borderStyle: "dashed", borderColor: colors.edge, backgroundColor: colors.paper },
});
