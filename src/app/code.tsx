import { Redirect, router, useLocalSearchParams } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { IconTile, RoundButton } from "@/components/flow";
import { AlertIcon } from "@/components/icons";
import { Screen } from "@/components/screen";
import { Text, TextInput } from "@/components/text";
import { Button, FormError, text } from "@/components/ui";
import { colors } from "@/constants/theme";
import { ApiError, requestCode, verifyCode } from "@/lib/api";
import { useSession } from "@/lib/session";

const RESEND_AFTER = 60;
/** The emailed code is 8 digits (`otp_length` on the website's Supabase project). */
const DIGITS = 8;

/**
 * SIGNING IN, step two: the code from the email.
 *
 * One box per digit, drawn over a single hidden field, so pasting and the
 * keyboard's suggested code both work. On success the session is stored, the
 * session provider reads the profile, and the root layout moves the person on
 * by itself: to onboarding for a new account, to the app for a member.
 */
export default function Code() {
  const { email } = useLocalSearchParams<{ email?: string }>();
  const { refresh } = useSession();
  const input = useRef<React.ComponentRef<typeof TextInput>>(null);
  const [code, setCode] = useState("");
  const [focused, setFocused] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [wait, setWait] = useState(RESEND_AFTER);

  useEffect(() => {
    if (wait <= 0) return;
    const t = setTimeout(() => setWait((w) => w - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);

  async function verify() {
    setError(null);
    setPending(true);
    try {
      await verifyCode(String(email), code);
      await refresh();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "We could not reach Deuce. Check your connection.");
      setPending(false);
    }
  }

  async function resend() {
    setError(null);
    setNotice(null);
    try {
      await requestCode(String(email), "login");
      setNotice("A new code is on its way. The old one no longer works.");
      setCode("");
      setWait(RESEND_AFTER);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "We could not reach Deuce. Check your connection.");
    }
  }

  // Opened without an address (a restored screen, a stray link): start again.
  if (!email) return <Redirect href="/sign-in" />;

  return (
    <Screen
      bare
      footer={
        <>
          <Button label="Continue" onPress={verify} pending={pending} disabled={code.length < 6} />
          <View style={styles.under}>
            {wait > 0 ? (
              <Text style={text.small} accessibilityLabel={`You can ask for a new code in ${wait} seconds`}>
                New code in <Text style={styles.timer}>0:{String(wait).padStart(2, "0")}</Text>
              </Text>
            ) : (
              <Pressable accessibilityRole="button" onPress={resend} hitSlop={8}>
                <Text style={styles.link}>Send a new code</Text>
              </Pressable>
            )}
            <Pressable accessibilityRole="button" onPress={() => router.back()} hitSlop={8}>
              <Text style={styles.link}>Use another email</Text>
            </Pressable>
          </View>
        </>
      }
    >
      <View style={styles.top}>
        <RoundButton icon="chevron.left" label="Back" onPress={() => router.back()} />
      </View>
      <IconTile icon="envelope" />
      <Text style={text.h1} accessibilityRole="header">
        Check your inbox
      </Text>
      <Text style={[text.body, styles.lead]}>
        We sent a code to <Text style={text.strong}>{email}</Text>. It is in the subject line, so the notification shows
        it.
      </Text>

      <Pressable
        onPress={() => input.current?.focus()}
        style={styles.boxes}
        accessible={false}
        importantForAccessibility="no-hide-descendants"
      >
        {Array.from({ length: DIGITS }, (_, i) => {
          const here = focused && code.length < DIGITS && i === code.length;
          return (
            <View key={i} style={[styles.box, code[i] ? styles.boxFilled : null, here && styles.boxHere]}>
              <Text style={styles.digit}>{code[i] ?? ""}</Text>
            </View>
          );
        })}
      </Pressable>
      <TextInput
        ref={input}
        value={code}
        onChangeText={(v) => setCode(v.replace(/\D/g, "").slice(0, DIGITS))}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        keyboardType="number-pad"
        textContentType="oneTimeCode"
        autoComplete="one-time-code"
        autoFocus
        maxLength={DIGITS + 4}
        accessibilityLabel="Your code"
        style={styles.hidden}
        caretHidden
      />

      <FormError message={error} />
      {notice ? <Text style={[text.small, { marginTop: 8 }]}>{notice}</Text> : null}

      <View style={styles.card}>
        <AlertIcon size={20} color={colors.danger} />
        <Text style={[text.small, styles.cardText]}>
          <Text style={text.strong}>Not there?</Text> Look in Junk or the Other tab: Bocconi mail runs on Outlook, which
          sometimes files new senders there.
        </Text>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  top: { minHeight: 48, justifyContent: "center", marginBottom: 18 },
  lead: { marginTop: 10 },
  boxes: { flexDirection: "row", gap: 6, marginTop: 28 },
  box: {
    flex: 1,
    height: 58,
    borderRadius: 14,
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.rule,
    alignItems: "center",
    justifyContent: "center",
  },
  boxFilled: { borderWidth: 2, borderColor: colors.ink },
  boxHere: { borderWidth: 2, borderColor: colors.court, shadowColor: colors.court, shadowOpacity: 0.6, shadowRadius: 4 },
  digit: { fontFamily: "display", fontSize: 26, fontWeight: "800", color: colors.ink },
  hidden: { position: "absolute", width: 1, height: 1, opacity: 0 },
  card: {
    flexDirection: "row",
    gap: 12,
    alignItems: "flex-start",
    marginTop: 26,
    padding: 16,
    borderRadius: 22,
    backgroundColor: colors.surface,
  },
  cardText: { flex: 1, color: colors.inkSoft },
  under: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingHorizontal: 6, paddingVertical: 8 },
  timer: { fontWeight: "700", color: colors.ink },
  link: { fontSize: 14, fontWeight: "700", color: colors.courtText },
});
