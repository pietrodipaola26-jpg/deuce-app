import { router } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import { useState } from "react";
import { ScrollView } from "react-native";

import { ConfirmDelete } from "@/components/confirm-delete";
import { pieces } from "@/components/org-pieces";
import { Group, Row } from "@/components/rows";
import { Text } from "@/components/text";
import { FormError, text } from "@/components/ui";
import { useMyData } from "@/lib/account";
import { api, ApiError } from "@/lib/api";
import { env } from "@/lib/env";
import { useSession } from "@/lib/session";

/**
 * THE ORGANISER'S SETTINGS, the website's /organiser/settings and profile:
 * the organisation, the rules, signing out, and deleting the account (00049),
 * which the App Store requires in the app.
 */
export default function OrganiserSettings() {
  const { signOut } = useSession();
  // Download only: an organiser deletes through DELETE /organiser, below.
  const data = useMyData();
  const legal = (page: string) => WebBrowser.openBrowserAsync(`${env.EXPO_PUBLIC_API_URL}/legal/${page}`);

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
      <ScrollView style={pieces.page} contentContainerStyle={pieces.content}>
        <Group title="Your organisation">
          <Row label="Name, acronym and bio" onPress={() => router.push("/organiser/profile")} />
        </Group>
        <Group title="Your data">
          <Text style={[text.small, { paddingHorizontal: 16, paddingTop: 12 }]}>
            Everything Deuce holds about this account, as one file: the organisation, the terms you accepted, your
            members and requests, and your alerts.
          </Text>
          <Row label={data.busy === "export" ? "Building your file…" : "Download my data"} onPress={data.exportData} />
        </Group>
        <Group title="The rules">
          <Row label="Organiser terms" onPress={() => legal("organiser-terms")} />
          <Row label="Community rules" onPress={() => legal("community")} />
          <Row label="Privacy" onPress={() => legal("privacy")} />
        </Group>
        <FormError message={data.error} />
        <Group>
          <Row label="Log out" onPress={signOut} />
          <Row label="Delete the organiser account" danger onPress={() => setAsking(true)} />
        </Group>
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
