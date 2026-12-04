import { router, useCanGoBack } from "expo-router";
import { useRef, useState } from "react";
import { Image, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Circle, Path } from "react-native-svg";

import { RoundButton } from "@/components/flow";
import { ArrowRightIcon, ShieldIcon } from "@/components/icons";
import { Text } from "@/components/text";
import { Button, Field, FormError, text } from "@/components/ui";
import { colors } from "@/constants/theme";
import { ApiError, requestCode } from "@/lib/api";

/**
 * SIGNING IN, step one: a Bocconi address.
 *
 * One screen for signing up and signing in, as the website's code path does
 * underneath: a student does not care which they are doing. The server checks
 * the domain, the rate limits and sends the code.
 *
 * A night court at the top, the address on a chalk sheet below it. When the
 * keyboard opens, the sheet scrolls up with it.
 */
export default function SignIn() {
  const insets = useSafeAreaInsets();
  const canGoBack = useCanGoBack();
  const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);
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
    <KeyboardAvoidingView style={styles.page} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScrollView
        ref={scroll}
        contentContainerStyle={{ flexGrow: 1 }}
        keyboardShouldPersistTaps="handled"
        bounces={false}
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.hero, { paddingTop: insets.top + 12 }]}>
          <Court />
          <View style={styles.bar}>
            {canGoBack ? <RoundButton dark icon="chevron.left" label="Back" onPress={() => router.back()} /> : null}
            <View style={styles.brand}>
              <Image source={require("../../assets/images/icon.png")} style={styles.logo} accessibilityIgnoresInvertColors />
              <Text style={styles.brandName}>Deuce</Text>
            </View>
          </View>
          <View style={styles.words}>
            <Text style={styles.title} accessibilityRole="header">
              Your next game{"\n"}is one tap away.
            </Text>
            <Text style={styles.lead}>Tennis and padel with Bocconi students, at your level.</Text>
          </View>
        </View>

        <View style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, 16) + 10 }]}>
          <Field
            label="Your Bocconi email"
            hint="We email you a code. No password, ever."
            value={email}
            onChangeText={setEmail}
            onFocus={() => setTimeout(() => scroll.current?.scrollToEnd(), 250)}
            placeholder="name@studbocconi.it"
            autoCapitalize="none"
            autoComplete="email"
            autoCorrect={false}
            keyboardType="email-address"
            textContentType="emailAddress"
            returnKeyType="send"
            onSubmitEditing={send}
          />
          <FormError message={error} />
          <Button label="Email me a code" onPress={send} pending={pending} disabled={!email.trim()} icon={ArrowRightIcon} />
          <View style={styles.note}>
            <ShieldIcon size={18} color={colors.courtText} />
            <Text style={[text.small, styles.noteText]}>
              Bocconi addresses only, so everyone on court is one of us. Your address is never shown to another player
              and never sold.
            </Text>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

/** The court drawn in faint lines, with the ball waiting on it. */
function Court() {
  return (
    <Svg width="100%" height="100%" viewBox="0 0 402 440" preserveAspectRatio="xMidYMax slice" style={StyleSheet.absoluteFill}>
      <Path d="M201 170V440" stroke="#17302a" strokeWidth={3} />
      <Path d="M40 170H362M40 380H362M40 170V440M362 170V440" stroke="#17302a" strokeWidth={3} fill="none" />
      <Circle cx={316} cy={226} r={15} fill={colors.court} />
    </Svg>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.band },
  hero: { flexGrow: 1, minHeight: 380, paddingHorizontal: 24, paddingBottom: 40, overflow: "hidden" },
  bar: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 44 },
  brand: { flexDirection: "row", alignItems: "center", gap: 10 },
  logo: { width: 40, height: 40, borderRadius: 11 },
  brandName: { fontFamily: "display", fontSize: 24, fontWeight: "800", letterSpacing: -1, color: colors.court },
  words: { marginTop: "auto", gap: 14 },
  title: { fontFamily: "display", fontSize: 42, lineHeight: 43, fontWeight: "800", letterSpacing: -1.9, color: colors.onBand },
  lead: { fontSize: 16, lineHeight: 22, fontWeight: "500", color: colors.onBandSoft },
  sheet: {
    backgroundColor: colors.paper,
    borderTopLeftRadius: 34,
    borderTopRightRadius: 34,
    paddingTop: 30,
    paddingHorizontal: 24,
    gap: 4,
  },
  note: {
    flexDirection: "row",
    gap: 10,
    alignItems: "flex-start",
    marginTop: 18,
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 18,
    backgroundColor: colors.chip,
  },
  noteText: { flex: 1, color: colors.inkSoft },
});
