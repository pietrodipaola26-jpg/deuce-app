import { useQueryClient } from "@tanstack/react-query";
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { ShieldIcon } from "@/components/icons";
import { Text } from "@/components/text";
import { Screen } from "@/components/screen";
import { Button, Field, FormError, Heading, text } from "@/components/ui";
import { colors } from "@/constants/theme";
import { api, ApiError } from "@/lib/api";

/**
 * REPORTING A PLAYER, the website's report dialog: a reason in plain words,
 * an optional detail, then a student moderator is told. The policy decides
 * who may report whom, and the limit is generous on purpose: nobody should
 * wait to report a safety problem.
 */
const REASONS = [
  { id: "no_show", label: "They did not turn up" },
  { id: "conduct", label: "How they behaved" },
  { id: "safety", label: "I felt unsafe" },
  { id: "spam", label: "Spam or soliciting" },
  { id: "other", label: "Something else" },
] as const;

export default function Report() {
  const { subjectId, gameId, name } = useLocalSearchParams<{ subjectId: string; gameId?: string; name?: string }>();
  const client = useQueryClient();
  const [reason, setReason] = useState<(typeof REASONS)[number]["id"]>("conduct");
  const [detail, setDetail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function send() {
    setError(null);
    setPending(true);
    try {
      const r = await api<{ message: string }>("POST", "/reports", { subjectId, gameId: gameId || "", reason, detail });
      setDone(r.message);
      void client.invalidateQueries({ queryKey: ["my-reports"] });
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "We could not reach Deuce. Check your connection.");
    } finally {
      setPending(false);
    }
  }

  if (done) {
    return (
      <Screen footer={<Button label="Done" onPress={() => router.back()} />}>
        <Heading title="Thank you" lead={done} />
      </Screen>
    );
  }

  return (
    <Screen
      footer={
        <>
          <Button variant="ink" label="Send the report" onPress={send} pending={pending} />
          <Button variant="quiet" label="Never mind" onPress={() => router.back()} disabled={pending} />
        </>
      }
    >
      <Text style={text.eyebrow}>Report {name || "this player"}</Text>
      <Text style={[text.h1, { marginTop: 10 }]} accessibilityRole="header">
        What happened?
      </Text>
      <View style={styles.reasons} accessibilityRole="radiogroup">
        {REASONS.map((r) => {
          const on = reason === r.id;
          return (
            <Pressable key={r.id} accessibilityRole="radio" accessibilityState={{ checked: on }} onPress={() => setReason(r.id)}>
              <View style={[styles.reason, on && styles.reasonOn]}>
                <View style={[styles.radio, on && styles.radioOn]} />
                <Text style={styles.reasonText}>{r.label}</Text>
              </View>
            </Pressable>
          );
        })}
      </View>
      <Field
        label="Anything a moderator should know"
        optional
        value={detail}
        onChangeText={setDetail}
        multiline
        maxLength={1000}
        style={{ minHeight: 110, paddingTop: 14, textAlignVertical: "top" }}
      />
      <View style={styles.note}>
        <ShieldIcon size={18} color={colors.courtText} />
        <Text style={[text.small, { flex: 1, color: colors.inkSoft }]}>
          This goes to a student moderator. It is confidential. {(name || "They").split(" ")[0]} is not told who reported
          them. It only shows on their profile if a moderator agrees with it.
        </Text>
      </View>
      <Text style={[text.small, { marginTop: 12 }]}>
        If you are in danger, contact the police on 112 first. Deuce is not an emergency service.
      </Text>
      <FormError message={error} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  reasons: { gap: 8, marginTop: 20, marginBottom: 22 },
  reason: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 15,
    borderRadius: 18,
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.rule,
  },
  reasonOn: { borderColor: colors.ink, borderWidth: 2 },
  radio: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: colors.edge },
  radioOn: { borderWidth: 7, borderColor: colors.ink },
  reasonText: { flex: 1, fontSize: 16, fontWeight: "600", color: colors.ink },
  note: { flexDirection: "row", gap: 10, alignItems: "flex-start", padding: 14, borderRadius: 16, backgroundColor: colors.chip },
});
