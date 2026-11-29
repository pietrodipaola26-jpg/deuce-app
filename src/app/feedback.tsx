import { router } from "expo-router";
import { useState } from "react";


import { Text } from "@/components/text";
import { Screen } from "@/components/screen";
import { Button, Field, FormError, Heading, text } from "@/components/ui";
import { api, ApiError } from "@/lib/api";

/**
 * FEEDBACK, the app's version of the website's feedback button: a short note
 * to the moderator, sent with the screen it came from. Nobody but the moderator
 * reads it. To report a person, the report screen is the right place, and the
 * note says so.
 */
export default function Feedback() {
  const [body, setBody] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [pending, setPending] = useState(false);

  async function send() {
    setError(null);
    setPending(true);
    try {
      await api("POST", "/feedback", { page: "app/settings", body });
      setBody("");
      setDone(true);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "We could not reach Deuce. Check your connection.");
    } finally {
      setPending(false);
    }
  }

  if (done) {
    return (
      <Screen footer={<Button label="Close" onPress={() => router.back()} />}>
        <Heading title="Thank you" lead="The moderator will read it." />
      </Screen>
    );
  }

  return (
    <Screen
      footer={
        <>
          <Button label="Send" onPress={send} pending={pending} disabled={!body.trim()} />
          <Button label="Cancel" variant="quiet" onPress={() => router.back()} />
        </>
      }
    >
      <Heading title="Tell us what is working and what is not" />
      <Text style={[text.small, { marginBottom: 16 }]}>
        It goes to the moderator with the page you are on. To report a person, use{" "}
        <Text style={text.link} accessibilityRole="link" onPress={() => router.replace("/reports")}>
          the report page
        </Text>
        .
      </Text>
      <FormError message={error} />
      <Field
        label="Your feedback"
        value={body}
        onChangeText={setBody}
        multiline
        maxLength={2000}
        style={{ minHeight: 140, paddingTop: 14, textAlignVertical: "top" }}
      />
    </Screen>
  );
}
