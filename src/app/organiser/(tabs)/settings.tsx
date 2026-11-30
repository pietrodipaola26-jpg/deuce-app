import { router } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import { useState } from "react";
import { Alert, ScrollView } from "react-native";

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
  const [error, setError] = useState<string | null>(null);
  // Download only: an organiser deletes through DELETE /organiser, below.
  const data = useMyData();
  const legal = (page: string) => WebBrowser.openBrowserAsync(`${env.EXPO_PUBLIC_API_URL}/legal/${page}`);

  function confirmDelete() {
    Alert.prompt(
      "Delete the organiser account",
      "This is immediate and cannot be undone. Your games still to come are cancelled and their players told. The organisation and its members are removed. Games already played stay in players' history, shown as \"Organiser deleted\". This address can never be used on Deuce again.\n\nType DELETE to confirm.",
      [
        { text: "Keep the account", style: "cancel" },
        {
          text: "Delete the account for good",
          style: "destructive",
          onPress: async (typed?: string) => {
            if (typed?.trim() !== "DELETE") {
              setError("Type DELETE, in capitals, to delete the account.");
              return;
            }
            try {
              await api("DELETE", "/organiser");
              await signOut();
            } catch (e) {
              setError(e instanceof ApiError ? e.message : "We could not delete the account. Please try again.");
            }
          },
        },
      ],
      "plain-text",
    );
  }

  return (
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
      <FormError message={error ?? data.error} />
      <Group>
        <Row label="Log out" onPress={signOut} />
        <Row label="Delete the organiser account" danger onPress={confirmDelete} />
      </Group>
    </ScrollView>
  );
}
