import { Pressable, StyleSheet, View } from "react-native";

import { Text } from "@/components/text";
import { LEVELS } from "@/constants/levels";
import { colors } from "@/constants/theme";

/**
 * THE FIVE LEVELS AS CARDS: the number, the name, the sentence a player
 * recognises about their own game, and five bars. The chosen one turns night.
 * `none` adds a first card for "I do not play this", which is a choice too.
 */
export function LevelCards({
  value,
  onChange,
  none,
}: {
  value: number | null;
  onChange: (value: number | null) => void;
  none?: string;
}) {
  return (
    <View style={styles.list} accessibilityRole="radiogroup">
      {none ? (
        <Pressable
          accessibilityRole="radio"
          accessibilityState={{ checked: value === null }}
          accessibilityLabel={none}
          onPress={() => onChange(null)}
          style={[styles.none, value === null && styles.noneOn]}
        >
          <Text style={[styles.noneText, value === null && { color: colors.ink }]}>{none}</Text>
        </Pressable>
      ) : null}
      {LEVELS.map((l) => {
        const on = value === l.value;
        return (
          <Pressable
            key={l.value}
            accessibilityRole="radio"
            accessibilityState={{ checked: on }}
            accessibilityLabel={`${l.value} ${l.name}. ${l.tell}`}
            onPress={() => onChange(l.value)}
            style={({ pressed }) => [styles.card, on && styles.cardOn, pressed && !on && { opacity: 0.8 }]}
          >
            <Text style={[styles.number, on && { color: colors.court }]}>{l.value}</Text>
            <View style={styles.words}>
              <Text style={[styles.name, on && { color: colors.onBand }]}>{l.name}</Text>
              <Text style={[styles.tell, on && { color: colors.onBandSoft }]}>{l.tell}</Text>
            </View>
            <Bars level={l.value} on={on} />
          </Pressable>
        );
      })}
    </View>
  );
}

/**
 * Five rising bars: the first `level` filled, or with `range`, the levels a
 * game takes ("2 to 4" fills the second to the fourth).
 */
export function Bars({ level, on, range }: { level: number; on?: boolean; range?: [number, number] }) {
  const filled = (i: number) => (range ? i + 1 >= range[0] && i + 1 <= range[1] : i < level);
  return (
    <View style={styles.bars} accessible={false} importantForAccessibility="no-hide-descendants">
      {[0, 1, 2, 3, 4].map((i) => (
        <View
          key={i}
          style={[
            styles.bar,
            { height: 8 + i * 4 },
            filled(i) ? { backgroundColor: on ? colors.court : colors.ink } : on && { backgroundColor: colors.bandLine },
          ]}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: 8 },
  card: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    minHeight: 70,
    paddingVertical: 12,
    paddingHorizontal: 18,
    borderRadius: 22,
    backgroundColor: colors.surface,
    shadowColor: colors.band,
    shadowOpacity: 0.08,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
  },
  cardOn: { backgroundColor: colors.band, shadowOpacity: 0.3 },
  number: { fontFamily: "display", fontSize: 26, fontWeight: "800", letterSpacing: -1, color: colors.ink, width: 22 },
  words: { flex: 1, minWidth: 0, gap: 2 },
  name: { fontFamily: "display", fontSize: 16, fontWeight: "800", letterSpacing: -0.3, color: colors.ink },
  tell: { fontSize: 13, lineHeight: 17, fontWeight: "500", color: colors.inkFaint },
  bars: { flexDirection: "row", alignItems: "flex-end", gap: 3 },
  bar: { width: 5, borderRadius: 2, backgroundColor: colors.rule },
  none: {
    minHeight: 48,
    borderRadius: 999,
    borderWidth: 1.5,
    borderColor: colors.rule,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 18,
  },
  noneOn: { borderColor: colors.ink, backgroundColor: colors.surface },
  noneText: { fontSize: 15, fontWeight: "700", color: colors.inkSoft },
});
