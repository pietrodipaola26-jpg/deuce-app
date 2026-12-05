import { useQuery } from "@tanstack/react-query";
import * as WebBrowser from "expo-web-browser";
import { Image, StyleSheet, View } from "react-native";

import { IconTile } from "@/components/flow";
import { ConfirmDelete } from "@/components/confirm-delete";
import { Screen } from "@/components/screen";
import { Text } from "@/components/text";
import { Button, FormError, text } from "@/components/ui";
import { colors } from "@/constants/theme";
import { PLAYER_DELETE, useMyData } from "@/lib/account";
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
  const { error, busy, exportData, asking, confirmDelete, closeDelete, deleteAccount } = useMyData();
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
      <Screen bare footer={<Button variant="outline" label="Log out" onPress={signOut} />}>
        <Brand />
        <IconTile icon="xmark" tone="danger" />
        <Text style={text.h1} accessibilityRole="header">
          This organiser account was deleted.
        </Text>
        <Text style={[text.body, styles.lead]}>
          Its organisation and members were removed on {formatDayMonth(d.closed_at)}, and this address cannot be used on
          Deuce again.
        </Text>
      </Screen>
    );
  }

  const suspended = !!profile?.suspended_at && !profile.banned_at;
  const since = d ? (d.banned_at ?? d.suspended_at) : null;
  const reason = d ? (suspended ? d.suspended_reason : d.banned_reason) : null;

  return (
    <>
      <Screen bare footer={<Button variant="outline" label="Log out" onPress={signOut} />}>
        <Brand />
        <IconTile icon={suspended ? "pause.fill" : "xmark"} tone="danger" />
        {since ? (
          <View style={styles.tag}>
            <Text style={styles.tagText}>
              {suspended ? "Suspended" : "Closed"} on {formatDayMonth(since)}
            </Text>
          </View>
        ) : null}
        <Text style={text.h1} accessibilityRole="header">
          {suspended ? "This account is suspended." : "This account has been closed."}
        </Text>
        <Text style={[text.body, styles.lead]}>
          A student moderator {suspended ? "suspended" : "closed"} this account
          {suspended
            ? ", and your upcoming games were cancelled or left. A suspension can be lifted by the moderator, and you are told when it is."
            : ", and other members can no longer see you."}
        </Text>
        {reason ? (
          <View style={styles.reason}>
            <Text style={[text.eyebrow, { marginBottom: 8 }]}>From the moderators</Text>
            <Text style={styles.reasonText}>“{reason}”</Text>
          </View>
        ) : null}
        <Text style={[text.body, { marginTop: 18 }]}>
          This decision is final. You can read the{" "}
          <Text style={text.link} onPress={() => WebBrowser.openBrowserAsync(`${env.EXPO_PUBLIC_API_URL}/legal/community`)}>
            community rules
          </Text>{" "}
          at any time.
        </Text>

        <View style={styles.data}>
          <Text style={text.small}>
            You can still delete everything Deuce holds about you, and doing so is immediate. It removes your profile, your
            seats in games, the messages you wrote and the ratings you gave.
          </Text>
          <FormError message={error} />
          <Button
            variant="quiet"
            label={busy === "export" ? "Building your file…" : "Download a copy of everything Deuce holds about you"}
            onPress={exportData}
          />
          <Button variant="danger" label={busy === "delete" ? "Deleting…" : "Delete my account"} onPress={confirmDelete} />
        </View>
      </Screen>
      {/* Outside the Screen's ScrollView, like Me's. */}
      {asking ? <ConfirmDelete {...PLAYER_DELETE} onConfirm={deleteAccount} onClose={closeDelete} /> : null}
    </>
  );
}

/** The logo and name, the only way out of here being the buttons below. */
function Brand() {
  return (
    <View style={styles.brand}>
      <Image source={require("../../assets/images/icon.png")} style={styles.logo} accessibilityIgnoresInvertColors />
      <Text style={styles.brandName}>Deuce</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  brand: { flexDirection: "row", alignItems: "center", gap: 8, minHeight: 48, marginBottom: 30 },
  logo: { width: 30, height: 30, borderRadius: 8 },
  brandName: { fontFamily: "display", fontSize: 19, fontWeight: "800", letterSpacing: -0.8, color: colors.ink },
  tag: {
    alignSelf: "flex-start",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: colors.dangerWash,
    marginBottom: 14,
  },
  tagText: { fontSize: 13, fontWeight: "700", color: colors.danger },
  lead: { marginTop: 10 },
  reason: {
    marginTop: 22,
    paddingVertical: 18,
    paddingRight: 18,
    paddingLeft: 20,
    backgroundColor: colors.surface,
    borderLeftWidth: 4,
    borderLeftColor: colors.ink,
    borderTopLeftRadius: 8,
    borderBottomLeftRadius: 8,
    borderTopRightRadius: 24,
    borderBottomRightRadius: 24,
  },
  reasonText: { fontSize: 16, lineHeight: 23, fontWeight: "500", color: colors.ink },
  data: { marginTop: 28, paddingTop: 18, borderTopWidth: 1, borderTopColor: colors.rule, gap: 4 },
});
