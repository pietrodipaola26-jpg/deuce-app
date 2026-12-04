import type { ReactNode } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { SymbolView, type SymbolViewProps } from "expo-symbols";

import { Text } from "@/components/text";
import { colors } from "@/constants/theme";

/**
 * THE TOP OF A STEP-BY-STEP SCREEN (the code, onboarding): a round back button
 * on the left, and the progress on the right when there is one.
 */
export function FlowTop({
  onBack,
  backLabel = "Back",
  step,
  of,
  right,
}: {
  onBack?: () => void;
  backLabel?: string;
  step?: number;
  of?: number;
  right?: ReactNode;
}) {
  return (
    <View style={styles.top}>
      {onBack ? <RoundButton icon="chevron.left" label={backLabel} onPress={onBack} /> : <View style={styles.spacer} />}
      {step && of ? <Progress step={step} of={of} /> : null}
      {right ?? <View style={styles.spacer} />}
    </View>
  );
}

/** "Step 2 of 3" as three short bars; read out in full. */
export function Progress({ step, of }: { step: number; of: number }) {
  return (
    <View style={styles.progress} accessible accessibilityLabel={`Step ${step} of ${of}`}>
      <View style={styles.bars}>
        {Array.from({ length: of }, (_, i) => (
          <View key={i} style={[styles.bar, i < step && styles.barOn]} />
        ))}
      </View>
      <Text style={styles.count}>
        {step} of {of}
      </Text>
    </View>
  );
}

/** A 44-point round button with an SF Symbol: back, close, more. `dark` sits on a night background. */
export function RoundButton({
  icon,
  label,
  onPress,
  dark,
}: {
  icon: SymbolViewProps["name"];
  label: string;
  onPress: () => void;
  dark?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      hitSlop={6}
      style={({ pressed }) => [styles.round, dark && styles.roundDark, pressed && { opacity: 0.7 }]}
    >
      <SymbolView name={icon} size={18} weight="semibold" tintColor={dark ? colors.onBand : colors.ink} />
    </Pressable>
  );
}

/** The rounded square with one icon that opens a screen: the envelope, the pause sign. */
export function IconTile({ icon, tone = "court" }: { icon: SymbolViewProps["name"]; tone?: "court" | "danger" }) {
  return (
    <View style={[styles.tile, { backgroundColor: tone === "court" ? colors.court : colors.dangerWash }]}>
      <SymbolView name={icon} size={28} weight="semibold" tintColor={tone === "court" ? colors.ink : colors.danger} />
    </View>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", minHeight: 48, marginBottom: 18 },
  spacer: { width: 44 },
  progress: { flexDirection: "row", alignItems: "center", gap: 10 },
  bars: { flexDirection: "row", gap: 6 },
  bar: { width: 34, height: 6, borderRadius: 3, backgroundColor: colors.rule },
  barOn: { backgroundColor: colors.ink },
  count: { fontSize: 13, fontWeight: "700", color: colors.inkFaint },
  round: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.rule,
    alignItems: "center",
    justifyContent: "center",
  },
  roundDark: { backgroundColor: colors.bandRaised, borderColor: colors.bandLine },
  tile: { width: 64, height: 64, borderRadius: 20, alignItems: "center", justifyContent: "center", marginBottom: 22 },
});
