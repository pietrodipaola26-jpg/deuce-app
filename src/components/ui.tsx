import type { ReactNode } from "react";
import { ActivityIndicator, Pressable, StyleSheet, View, type TextInputProps } from "react-native";

import { Text, TextInput } from "@/components/text";
import { colors } from "@/constants/theme";

/** The screen's big question, and the line under it. */
export function Heading({ title, lead }: { title: string; lead?: string }) {
  return (
    <View style={styles.heading}>
      <Text style={styles.title} accessibilityRole="header">
        {title}
      </Text>
      {lead ? <Text style={styles.lead}>{lead}</Text> : null}
    </View>
  );
}

type ButtonProps = {
  label: string;
  onPress: () => void;
  pending?: boolean;
  disabled?: boolean;
  variant?: "primary" | "ink" | "outline" | "danger" | "quiet";
};

/**
 * The acid-green button for the one thing a screen is for. `ink` is the dark
 * one, `outline` the second choice beside it, `danger` for leaving or deleting,
 * and `quiet` a plain link-like button.
 */
export function Button({ label, onPress, pending, disabled, variant = "primary" }: ButtonProps) {
  const off = disabled || pending;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!off, busy: !!pending }}
      onPress={onPress}
      disabled={off}
      style={({ pressed }) => [
        styles.button,
        styles[variant],
        pressed && !off && { opacity: 0.8 },
        off && { opacity: 0.5 },
      ]}
    >
      {pending ? (
        <ActivityIndicator color={variant === "ink" ? colors.onBand : colors.ink} />
      ) : (
        <Text style={[styles.buttonText, labelTones[variant]]}>{label}</Text>
      )}
    </Pressable>
  );
}

type FieldProps = TextInputProps & { label: string; hint?: string; error?: string; optional?: boolean };

/** A labelled text field, with its hint and its error under it. */
export function Field({ label, hint, error, optional, style, ...input }: FieldProps) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>
        {label}
        {optional ? <Text style={styles.optional}>  optional</Text> : null}
      </Text>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={colors.inkFaint}
        style={[styles.input, error ? styles.inputError : null, style]}
        {...input}
      />
      {error ? (
        <Text style={styles.error} accessibilityRole="alert">
          {error}
        </Text>
      ) : hint ? (
        <Text style={styles.hint}>{hint}</Text>
      ) : null}
    </View>
  );
}

/** A sentence from the server, shown as written. */
export function FormError({ message }: { message?: string | null }) {
  if (!message) return null;
  return (
    <Text style={styles.formError} accessibilityRole="alert">
      {message}
    </Text>
  );
}

/** A choice that is on or off: a level, a language. */
export function Chip({
  label,
  selected,
  onPress,
  icon,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
  icon?: (color: string) => ReactNode;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={[styles.chip, selected && styles.chipOn]}
    >
      {icon?.(selected ? colors.court : colors.ink)}
      <Text style={[styles.chipText, selected && styles.chipTextOn]}>{label}</Text>
    </Pressable>
  );
}

/** A tick box with a sentence, for the two consents. */
export function Check({ checked, onPress, children }: { checked: boolean; onPress: () => void; children: ReactNode }) {
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked }}
      onPress={onPress}
      style={styles.check}
    >
      <View style={[styles.box, checked && styles.boxOn]}>{checked ? <Text style={styles.tick}>✓</Text> : null}</View>
      <View style={{ flex: 1 }}>{children}</View>
    </Pressable>
  );
}

export const text = StyleSheet.create({
  body: { fontSize: 15, lineHeight: 22, fontWeight: "500", color: colors.inkSoft },
  strong: { fontWeight: "700", color: colors.ink },
  link: { fontWeight: "700", color: colors.courtText, textDecorationLine: "underline" },
  small: { fontSize: 13, lineHeight: 18, fontWeight: "500", color: colors.inkFaint },
  /** The small capitals over a section. */
  eyebrow: { fontSize: 11, lineHeight: 14, fontWeight: "700", letterSpacing: 1.5, textTransform: "uppercase", color: colors.inkFaint },
});

const styles = StyleSheet.create({
  heading: { gap: 10, marginBottom: 24 },
  title: { fontFamily: "display", fontSize: 32, lineHeight: 34, fontWeight: "800", letterSpacing: -1.2, color: colors.ink },
  lead: { fontSize: 16, lineHeight: 23, fontWeight: "500", color: colors.inkSoft },
  button: { minHeight: 56, borderRadius: 999, alignItems: "center", justifyContent: "center", paddingHorizontal: 22 },
  primary: { backgroundColor: colors.court },
  ink: { backgroundColor: colors.band },
  outline: { backgroundColor: "transparent", borderWidth: 1.5, borderColor: colors.edge },
  danger: { backgroundColor: colors.dangerWash },
  quiet: { backgroundColor: "transparent", minHeight: 48 },
  buttonText: { fontSize: 17, fontWeight: "700", color: colors.ink },
  field: { gap: 8, marginBottom: 18 },
  label: { fontSize: 13, fontWeight: "700", color: colors.ink },
  optional: { fontWeight: "500", color: colors.inkFaint },
  input: {
    minHeight: 56,
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: colors.rule,
    backgroundColor: colors.surface,
    paddingHorizontal: 18,
    fontSize: 17,
    fontWeight: "500",
    letterSpacing: 0,
    color: colors.ink,
  },
  inputError: { borderColor: colors.danger },
  hint: { fontSize: 13, lineHeight: 18, fontWeight: "500", color: colors.inkFaint },
  error: { fontSize: 13, lineHeight: 18, fontWeight: "600", color: colors.danger },
  formError: {
    fontSize: 15,
    lineHeight: 21,
    fontWeight: "600",
    color: colors.danger,
    backgroundColor: colors.dangerWash,
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginBottom: 14,
    overflow: "hidden",
  },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    minHeight: 38,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.rule,
    backgroundColor: colors.surface,
    paddingHorizontal: 15,
  },
  chipOn: { backgroundColor: colors.band, borderColor: colors.band },
  chipText: { fontSize: 14, fontWeight: "600", color: colors.ink },
  chipTextOn: { color: colors.court },
  check: { flexDirection: "row", gap: 12, alignItems: "flex-start", marginBottom: 16 },
  box: {
    width: 24,
    height: 24,
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: colors.edge,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 1,
  },
  boxOn: { backgroundColor: colors.band, borderColor: colors.band },
  tick: { fontSize: 14, fontWeight: "800", color: colors.court },
});

const labelTones = StyleSheet.create({
  primary: {},
  ink: { color: colors.onBand },
  outline: {},
  danger: { color: colors.danger },
  quiet: { color: colors.courtText },
});
