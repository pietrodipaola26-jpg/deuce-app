import { useQueryClient } from "@tanstack/react-query";
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { View } from "react-native";

import { Text } from "@/components/text";
import { Screen } from "@/components/screen";
import { Button, Chip, Field, FormError, Heading, text } from "@/components/ui";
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
          <Button label="Send the report" onPress={send} pending={pending} />
          <Button variant="quiet" label="Never mind" onPress={() => router.back()} disabled={pending} />
        </>
      }
    >
      <Heading title={`Report ${name || "this player"}`} lead={`This goes to a student moderator. It is confidential. ${(name || "They").split(" ")[0]} is not told who reported them. It only shows on their profile if a moderator agrees with it.`} />
      <Text style={[text.strong, { marginBottom: 10 }]}>What happened?</Text>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 20 }}>
        {REASONS.map((r) => (
          <Chip key={r.id} label={r.label} selected={reason === r.id} onPress={() => setReason(r.id)} />
        ))}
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
      <Text style={text.small}>
        If you are in danger, contact the police on 112 first. Deuce is not an emergency service.
      </Text>
      <FormError message={error} />
    </Screen>
  );
}
