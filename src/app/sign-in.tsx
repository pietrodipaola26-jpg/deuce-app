import { router } from "expo-router";
import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";

import { Screen } from "@/components/screen";
import { Button, Field, FormError, text } from "@/components/ui";
import { colors } from "@/constants/theme";
import { ApiError, requestCode } from "@/lib/api";

/**
 * SIGNING IN, step one: a Bocconi address.
 *
 * One screen for signing up and signing in, as the website's code path does
 * underneath: a student does not care which they are doing. The server checks
 * the domain, the rate limits and sends the code.
 */
export default function SignIn() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function send() {
    setError(null);
    setPending(true);
    try {
      const { email: sent } = await requestCode(email, "login");
      router.push({ pathname: "/code", params: { email: sent } });
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "We could not reach Deuce. Check your connection.");
    } finally {
      setPending(false);
    }
  }

  return (
    <Screen
      bare
      footer={<Button label="Send me a code" onPress={send} pending={pending} disabled={!email.trim()} />}
    >
      <View style={styles.band}>
        <Text style={styles.brand}>Deuce</Text>
        <Text style={styles.tagline}>Tennis and padel at Bocconi.</Text>
      </View>
      <Text style={styles.title}>Sign in with your Bocconi email</Text>
      <Text style={[text.body, { marginBottom: 20 }]}>
        We email you a code. No password, ever: your Bocconi mailbox is what proves you belong here.
      </Text>
      <Field
        label="Bocconi email"
        value={email}
        onChangeText={setEmail}
        placeholder="name.surname@studbocconi.it"
        autoCapitalize="none"
        autoComplete="email"
        autoCorrect={false}
        keyboardType="email-address"
        textContentType="emailAddress"
        returnKeyType="send"
        onSubmitEditing={send}
      />
      <FormError message={error} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  band: {
    backgroundColor: colors.band,
    borderRadius: 24,
    paddingVertical: 40,
    paddingHorizontal: 24,
    marginTop: 32,
    marginBottom: 32,
    gap: 6,
  },
  brand: { fontSize: 44, fontWeight: "800", letterSpacing: -1, color: colors.court },
  tagline: { fontSize: 17, color: colors.onBandSoft },
  title: { fontSize: 24, fontWeight: "700", letterSpacing: -0.4, color: colors.ink, marginBottom: 8 },
});
