import { Pressable, StyleSheet, View } from "react-native";

import { Text } from "@/components/text";
import { colors, lift } from "@/constants/theme";

/** The settings list: a titled card of tappable rows, for players and organisers alike. */
export function Group({ title, children }: { title?: string; children: React.ReactNode }) {
  return (
    <View style={styles.group}>
      {title ? <Text style={styles.groupTitle}>{title}</Text> : null}
      <View style={styles.card}>
        {/* The inner view clips the corners; the -1 hides the first row's top line. */}
        <View style={styles.clip}>
          <View style={{ marginTop: -1 }}>{children}</View>
        </View>
      </View>
    </View>
  );
}

export function Row({ label, onPress, danger }: { label: string; onPress?: () => void; danger?: boolean }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [styles.row, pressed && { opacity: 0.6 }]}>
      <Text style={[styles.rowText, danger && { color: colors.danger }]}>{label}</Text>
      {!danger ? <Text style={styles.chevron}>›</Text> : null}
    </Pressable>
  );
}

/** A row that only states something: a label, and its value under or beside it. */
export function InfoRow({ label, value }: { label: string; value?: string }) {
  return (
    <View style={styles.row}>
      <Text style={[styles.rowText, { flex: 1 }]}>{label}</Text>
      {value ? <Text style={styles.value}>{value}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  group: { marginBottom: 24 },
  groupTitle: { fontSize: 11, fontWeight: "700", letterSpacing: 1.5, color: colors.inkFaint, textTransform: "uppercase", marginBottom: 10, marginLeft: 6 },
  card: { backgroundColor: colors.surface, borderRadius: 22, ...lift },
  clip: { borderRadius: 22, overflow: "hidden" },
  row: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", minHeight: 56, paddingHorizontal: 18, paddingVertical: 14, borderTopWidth: 1, borderTopColor: colors.line },
  rowText: { fontSize: 16, fontWeight: "600", color: colors.ink },
  chevron: { fontSize: 22, color: colors.edge },
  value: { fontSize: 15, fontWeight: "500", color: colors.inkFaint, marginLeft: 12 },
});
