import { StyleSheet, View } from "react-native";

import { Text } from "@/components/text";
import { colors } from "@/constants/theme";
import { formatLevels } from "@/lib/format";

/**
 * THE LEVEL METER, as on the website: five rising bars with the game's range
 * filled, then the numbers and the names in words. It answers "am I good enough
 * for this?" at a glance, and the words are the part that matters.
 */
export function LevelMeter({ min, max }: { min: number; max: number }) {
  const lo = Math.min(min, max);
  const hi = Math.max(min, max);
  return (
    <View
      accessible
      accessibilityLabel={`Level ${lo === hi ? lo : `${lo} to ${hi}`}, ${formatLevels(lo, hi)}`}
      style={styles.row}
    >
      <View style={styles.bars}>
        {[1, 2, 3, 4, 5].map((n) => (
          <View
            key={n}
            style={[styles.bar, { height: 7 + n * 2.5 }, n >= lo && n <= hi ? styles.on : null]}
          />
        ))}
      </View>
      <Text style={styles.words}>
        <Text style={styles.number}>Level {lo === hi ? lo : `${lo} to ${hi}`}</Text>
        <Text style={styles.names}> · {formatLevels(lo, hi)}</Text>
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 10, flexShrink: 1 },
  bars: { flexDirection: "row", alignItems: "flex-end", gap: 3 },
  bar: { width: 5, borderRadius: 2, backgroundColor: colors.line },
  on: { backgroundColor: colors.courtText },
  words: { flexShrink: 1, fontSize: 14, color: colors.inkSoft },
  number: { fontFamily: "display", fontWeight: "500", color: colors.ink },
  names: { color: colors.inkFaint },
});
