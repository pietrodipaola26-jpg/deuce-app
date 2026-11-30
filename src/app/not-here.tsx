import { useQuery } from "@tanstack/react-query";
import * as WebBrowser from "expo-web-browser";
import { StyleSheet, View } from "react-native";

import { Screen } from "@/components/screen";
import { Text } from "@/components/text";
import { Button, FormError, Heading, text } from "@/components/ui";
import { colors } from "@/constants/theme";
import { useMyData } from "@/lib/account";
import { env } from "@/lib/env";
import { formatDayMonth } from "@/lib/format";
import { useSession } from "@/lib/session";
import { supabase } from "@/lib/supabase";

/**
 * WHERE A CLOSED OR SUSPENDED ACCOUNT LANDS, the website's /closed page: so that
 * the decision is an explanation rather than a malfunction. The reason is the
 * moderator's own words.
 *
 * THE RIGHT TO ERASURE DOES NOT LAPSE WITH A BAN: settings sits behind the
 * member stage, so downloading the data and deleting the account are offered
 * here too. There is no appeal route, as on the website: the decision is final.
 */
export default function NotHere() {
  const { profile, signOut } = useSession();
  const { error, busy, exportData, confirmDelete } = useMyData();
  const decision = useQuery({
    queryKey: ["decision", profile?.id],
    enabled: !!profile,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("profiles")
        .select("banned_at, banned_reason, suspended_at, suspended_reason, closed_at")
        .eq("id", profile!.id)
        .single();
      if (error) throw new Error("We could not load the decision.");
      return data;
    },
  });
  const d = decision.data;

  // An organiser account that was deleted (00049): nothing more to explain.
  if (d?.closed_at && !d.banned_at && !d.suspended_at) {
    return (
      <Screen bare>
        <View style={{ marginTop: 80 }}>
          <Heading
            title="This organiser account was deleted."
            lead={`Its organisation and members were removed on ${formatDayMonth(d.closed_at)}, and this address cannot be used on Deuce again.`}
          />
          <Button variant="quiet" label="Log out" onPress={signOut} />
        </View>
      </Screen>
    );
  }

  const suspended = !!profile?.suspended_at && !profile.banned_at;
  const since = d ? (d.banned_at ?? d.suspended_at) : null;
  const reason = d ? (suspended ? d.suspended_reason : d.banned_reason) : null;

  return (
    <Screen bare>
      <View style={{ marginTop: 60 }}>
        <Heading title={suspended ? "This account is suspended." : "This account has been closed."} />
        <Text style={[text.body, { marginBottom: 16 }]}>
          A student moderator {suspended ? "suspended" : "closed"} this account
          {since ? ` on ${formatDayMonth(since)}` : ""}
          {suspended
            ? ", and your upcoming games were cancelled or left. A suspension can be lifted by the moderator, and you are told when it is."
            : ", and other members can no longer see you."}
        </Text>
        {reason ? (
          <View style={styles.reason}>
            <Text style={styles.reasonLabel}>The reason given</Text>
            <Text style={text.body}>“{reason}”</Text>
          </View>
        ) : null}
        <Text style={[text.body, { marginBottom: 24 }]}>
          This decision is final. You can read the{" "}
          <Text style={text.link} onPress={() => WebBrowser.openBrowserAsync(`${env.EXPO_PUBLIC_API_URL}/legal/community`)}>
            community rules
          </Text>{" "}
          at any time.
        </Text>

        <Text style={[text.small, { marginBottom: 10 }]}>
          You can still delete everything Deuce holds about you, and doing so is immediate. It removes your profile, your
          seats in games, the messages you wrote and the ratings you gave.
        </Text>
        <FormError message={error} />
        <Button
          variant="quiet"
          label={busy === "export" ? "Building your file…" : "Download a copy of everything Deuce holds about you"}
          onPress={exportData}
        />
        <Button variant="quiet" label={busy === "delete" ? "Deleting…" : "Delete my account"} onPress={confirmDelete} />
        <Button variant="quiet" label="Log out" onPress={signOut} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  reason: { backgroundColor: colors.surface, borderRadius: 14, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.edge, padding: 14, marginBottom: 16, gap: 6 },
  reasonLabel: { fontSize: 12, fontWeight: "700", letterSpacing: 0.5, textTransform: "uppercase", color: colors.inkFaint },
});
