import { router, Tabs } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ConfirmDelete } from "@/components/confirm-delete";
import { Mono, pieces } from "@/components/org-pieces";
import { Group, Row } from "@/components/rows";
import { Text } from "@/components/text";
import { FormError, text } from "@/components/ui";
import { colors } from "@/constants/theme";
import { useMyData } from "@/lib/account";
import { api, ApiError } from "@/lib/api";
import { env } from "@/lib/env";
import { useMyOrganisation } from "@/lib/organiser";
import { useSession } from "@/lib/session";

/**
 * THE ORGANISER'S SETTINGS, the website's /organiser/settings and profile:
 * the organisation as players see it, on night, then the data, the rules,
 * signing out, and deleting the account (00049), which the App Store requires
 * in the app.
 */
export default function OrganiserSettings() {
  const { profile, session, signOut } = useSession();
  const insets = useSafeAreaInsets();
  const org = useMyOrganisation(profile?.id);
  // Download only: an organiser deletes through DELETE /organiser, below.
  const data = useMyData();
  const legal = (page: string) => WebBrowser.openBrowserAsync(`${env.EXPO_PUBLIC_API_URL}/legal/${page}`);
  const o = org.data;
  const edit = () => router.push("/organiser/profile");

  // The app's own sheet, not iOS's prompt (see components/confirm-delete.tsx).
  const [asking, setAsking] = useState(false);
  async function deleteAccount() {
    try {
      await api("DELETE", "/organiser");
      await signOut();
    } catch (e) {
      throw new Error(e instanceof ApiError ? e.message : "We could not delete the account. Please try again.");
    }
  }

  return (
    <>
      <ScrollView style={pieces.page} contentContainerStyle={{ paddingBottom: 120 }}>
        <Tabs.Screen options={{ headerShown: false }} />
        <View style={[styles.hero, { paddingTop: insets.top + 14 }]}>
          <View style={styles.heroTop}>
            {o ? <Mono name={o.name} acronym={o.acronym} tint={o.tint} size={76} lit /> : <View style={{ height: 76 }} />}
            <Pressable accessibilityRole="button" onPress={edit} style={({ pressed }) => [styles.edit, pressed && { opacity: 0.7 }]}>
              <Text style={styles.editText}>Edit</Text>
            </Pressable>
          </View>
          <Text style={styles.name} accessibilityRole="header">
            {o?.name ?? ""}
          </Text>
          {o?.bio ? (
            <Text style={styles.bio} numberOfLines={3}>
              {o.bio}
            </Text>
          ) : null}
          <View style={styles.stats}>
            <Stat value={o ? String(o.members) : "–"} label={o?.members === 1 ? "member" : "members"} />
            <Stat value={o ? String(o.events_hosted) : "–"} label={o?.events_hosted === 1 ? "event hosted" : "events hosted"} />
            <Stat value={o ? String(o.games_hosted) : "–"} label={o?.games_hosted === 1 ? "game hosted" : "games hosted"} />
          </View>
          <Text style={styles.note}>This is how your organisation shows up to players in Events.</Text>
        </View>

        <View style={styles.body}>
          <Group title="Your organisation">
            <Row icon="flag" label="Name, acronym and bio" onPress={edit} />
          </Group>
          <Group title="Your data">
            <Text style={[text.small, { paddingHorizontal: 16, paddingTop: 12 }]}>
              Everything Deuce holds about this account, as one file: the organisation, the terms you accepted, your
              members and requests, and your alerts.
            </Text>
            <Row
              icon="arrow.down.doc"
              label={data.busy === "export" ? "Building your file…" : "Download my data"}
              onPress={data.exportData}
            />
          </Group>
          <Group title="The rules">
            <Row icon="doc.text" label="Organiser terms" onPress={() => legal("organiser-terms")} />
            <Row icon="checkmark.shield" label="Community rules" onPress={() => legal("community")} />
            <Row icon="lock" label="Privacy" onPress={() => legal("privacy")} />
          </Group>
          <FormError message={data.error} />
          <Group title="Account">
            <Row label="Log out" onPress={signOut} />
            <Row label="Delete the organiser account" danger onPress={() => setAsking(true)} />
          </Group>
          {session?.user.email ? (
            <Text style={[text.small, styles.signedIn]}>Signed in as {session.user.email}</Text>
          ) : null}
        </View>
      </ScrollView>
      {/* Outside the ScrollView, so its first tap is not spent closing the keyboard. */}
      {asking ? (
        <ConfirmDelete
          title="Delete the organiser account"
          message={'This is immediate and cannot be undone. Your games still to come are cancelled and their players told. The organisation and its members are removed. Games already played stay in players\' history, shown as "Organiser deleted". This address can never be used on Deuce again.'}
          confirmLabel="Delete the account for good"
          keepLabel="Keep the account"
          mismatch="Type DELETE, in capitals, to delete the account."
          onConfirm={deleteAccount}
          onClose={() => setAsking(false)}
        />
      ) : null}
    </>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <View style={{ flex: 1 }}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  hero: {
    backgroundColor: colors.band,
    paddingHorizontal: 20,
    paddingBottom: 22,
    borderBottomLeftRadius: 34,
    borderBottomRightRadius: 34,
  },
  heroTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" },
  edit: {
    height: 36,
    paddingHorizontal: 16,
    borderRadius: 18,
    backgroundColor: colors.bandRaised,
    borderWidth: 1,
    borderColor: colors.bandLine,
    justifyContent: "center",
  },
  editText: { fontSize: 14, fontWeight: "700", color: colors.onBand },
  name: { marginTop: 16, fontFamily: "display", fontSize: 30, fontWeight: "800", letterSpacing: -1.3, color: colors.onBand },
  bio: { marginTop: 6, fontSize: 14, lineHeight: 20, fontWeight: "500", color: colors.onBandSoft },
  stats: { flexDirection: "row", gap: 8, marginTop: 20, paddingTop: 16, borderTopWidth: 1, borderTopColor: colors.bandLine },
  statValue: { fontFamily: "display", fontSize: 28, fontWeight: "800", letterSpacing: -1.1, color: colors.court },
  statLabel: { fontSize: 12, fontWeight: "600", color: colors.onBandSoft },
  note: { marginTop: 16, fontSize: 13, lineHeight: 18, fontWeight: "500", color: colors.onBandSoft },
  body: { paddingHorizontal: 16, paddingTop: 22 },
  signedIn: { textAlign: "center", marginTop: -8 },
});
