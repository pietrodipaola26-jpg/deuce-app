import { StyleSheet } from "react-native";

import { Text } from "@/components/text";
import { colors } from "@/constants/theme";

export type ChipTone = "plain" | "accent" | "live" | "danger" | "warn";

/** The website's small status pill. */
export function StatusChip({ label, tone = "plain" }: { label: string; tone?: ChipTone }) {
  return <Text style={[styles.chip, tones[tone]]}>{label}</Text>;
}

const styles = StyleSheet.create({
  chip: { alignSelf: "flex-start", fontSize: 12, fontWeight: "500", borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4, overflow: "hidden" },
});

const tones = StyleSheet.create({
  plain: { color: colors.inkSoft, backgroundColor: "#f0f5ed" },
  accent: { color: colors.courtText, backgroundColor: colors.courtWash },
  live: { color: colors.courtText, backgroundColor: colors.courtWash },
  danger: { color: colors.danger, backgroundColor: colors.dangerWash },
  warn: { color: colors.warn, backgroundColor: colors.warnWash },
});
