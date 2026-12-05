import { Pressable, StyleSheet, View } from "react-native";
import { SymbolView, type SymbolViewProps } from "expo-symbols";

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

/** A tappable row: an optional icon on a chalk square, the label, an optional count, and a chevron. */
export function Row({
  label,
  onPress,
  danger,
  icon,
  detail,
}: {
  label: string;
  onPress?: () => void;
  danger?: boolean;
  icon?: SymbolViewProps["name"];
  detail?: string;
}) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [styles.row, pressed && { opacity: 0.6 }]}>
      {icon ? (
        <View style={styles.icon}>
          <SymbolView name={icon} size={16} weight="semibold" tintColor={colors.ink} />
        </View>
      ) : null}
      <Text style={[styles.rowText, { flex: 1 }, danger && { color: colors.danger }]}>{label}</Text>
      {detail ? <Text style={styles.value}>{detail}</Text> : null}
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
  icon: { width: 32, height: 32, borderRadius: 10, backgroundColor: colors.paper, alignItems: "center", justifyContent: "center", marginRight: 12 },
  rowText: { fontSize: 16, fontWeight: "600", color: colors.ink },
  chevron: { fontSize: 22, color: colors.edge, marginLeft: 10 },
  value: { fontSize: 15, fontWeight: "500", color: colors.inkFaint, marginLeft: 12 },
});
