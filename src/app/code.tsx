import { Redirect, router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";


import { Text } from "@/components/text";
import { Screen } from "@/components/screen";
import { Button, Field, FormError, Heading, text } from "@/components/ui";
import { ApiError, requestCode, verifyCode } from "@/lib/api";
import { useSession } from "@/lib/session";

const RESEND_AFTER = 60;

/**
 * SIGNING IN, step two: the code from the email.
 *
 * On success the session is stored, the session provider reads the profile,
 * and the root layout moves the person on by itself: to onboarding for a new
 * account, to the app for a member. Nothing here navigates.
 */
export default function Code() {
  const { email } = useLocalSearchParams<{ email?: string }>();
  const { refresh } = useSession();
  const [code, setCode] = useState("");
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
      setNotice("A new code is on its way.");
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
          <Button label="Continue" onPress={verify} pending={pending} disabled={code.trim().length < 6} />
          <Button
            variant="quiet"
            label={wait > 0 ? `Send a new code in ${wait}s` : "Send a new code"}
            onPress={resend}
            disabled={wait > 0}
          />
          <Button variant="quiet" label="Use a different email" onPress={() => router.back()} />
        </>
      }
    >
      <Heading
        title="Check your Bocconi inbox"
        lead={`We sent a code to ${email}. It can take up to a minute. Type it below and you are in. There is no password to set.`}
      />
      <Field
        label="Your code"
        hint="It is in the subject of the email, so the notification shows it."
        value={code}
        onChangeText={(v) => setCode(v.replace(/\D/g, "").slice(0, 10))}
        placeholder="123456"
        keyboardType="number-pad"
        textContentType="oneTimeCode"
        autoComplete="one-time-code"
        autoFocus
        style={{ fontSize: 24, letterSpacing: 6 }}
      />
      <FormError message={error} />
      {notice ? <Text style={text.small}>{notice}</Text> : null}
      <Text style={text.small}>
        Not there? Look in <Text style={text.strong}>Junk</Text>, or the <Text style={text.strong}>Other</Text> tab. Bocconi
        mail runs on Outlook, which sometimes files new senders there. The old code stops working as soon as a new one is
        sent.
      </Text>
    </Screen>
  );
}
