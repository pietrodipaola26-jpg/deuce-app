import { File, Paths } from "expo-file-system";
import { Link, router } from "expo-router";
import * as Sharing from "expo-sharing";
import * as WebBrowser from "expo-web-browser";
import { useState } from "react";
import { Alert, Pressable, ScrollView, StyleSheet, View } from "react-native";

import { Text } from "@/components/text";
import { FormError, text } from "@/components/ui";
import { colors } from "@/constants/theme";
import { api, ApiError } from "@/lib/api";
import { env } from "@/lib/env";
import { supabase } from "@/lib/supabase";
import { useSession } from "@/lib/session";

/**
 * SETTINGS: your profile, your record, your data, the rules, signing out, and
 * deleting the account, which the App Store requires to be in the app
 * (5.1.1(v)) and which the website's wording describes exactly.
 */
export default function Settings() {
  const { profile, signOut } = useSession();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<"export" | "delete" | null>(null);

  async function exportData() {
    setError(null);
    setBusy("export");
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      const response = await fetch(`${env.EXPO_PUBLIC_API_URL}/api/mobile/export`, {
        headers: session ? { Authorization: `Bearer ${session.access_token}` } : {},
      });
      if (!response.ok) {
        const body = (await response.json().catch(() => null)) as { error?: string } | null;
        throw new Error(body?.error ?? "We could not build your file just now. Please try again.");
      }
      const day = new Date().toISOString().slice(0, 10);
      const file = new File(Paths.cache, `deuce-my-data-${day}.json`);
      if (file.exists) file.delete();
      file.write(await response.text());
      await Sharing.shareAsync(file.uri, { mimeType: "application/json", dialogTitle: "Your Deuce data" });
    } catch (e) {
      setError(e instanceof Error ? e.message : "We could not build your file just now.");
    } finally {
      setBusy(null);
    }
  }

  function confirmDelete() {
    Alert.prompt(
      "Delete my account",
      "This is immediate and cannot be undone. Your profile, your seats in upcoming games, the messages you wrote, and the ratings you gave are all deleted. If you are hosting a game, cancel it first so the others are told.\n\nType DELETE to confirm.",
      [
        { text: "Keep my account", style: "cancel" },
        {
          text: "Delete my account for good",
          style: "destructive",
          onPress: async (typed?: string) => {
            if (typed?.trim() !== "DELETE") {
              setError("Type DELETE, in capitals, to delete your account.");
              return;
            }
            setBusy("delete");
            try {
              await api("DELETE", "/account");
              await signOut();
            } catch (e) {
              setError(e instanceof ApiError ? e.message : "We could not delete your account just now. Please try again.");
              setBusy(null);
            }
          },
        },
      ],
      "plain-text",
    );
  }

  const legal = (page: string) => WebBrowser.openBrowserAsync(`${env.EXPO_PUBLIC_API_URL}/legal/${page}`);

  return (
    <ScrollView style={styles.page} contentContainerStyle={styles.content}>
      <Group title="You">
        <Row label="Edit your profile" onPress={() => router.push("/profile")} />
        {profile ? (
          <Link href={{ pathname: "/players/[id]", params: { id: profile.id } }} asChild>
            <Row label="My record, as others see it" />
          </Link>
        ) : null}
      </Group>

      <Group title="Your data">
        <Text style={[text.small, styles.note]}>
          Everything Deuce holds about you, as one file: your account, profile, games, messages, ratings you gave,
          reports you filed, alerts and feedback. Ratings you received come as your average, because each one is
          anonymous.
        </Text>
        <Row label={busy === "export" ? "Building your file…" : "Download my data"} onPress={exportData} />
      </Group>

      <Group title="Deuce">
        <Row label="Report a player" onPress={() => router.push("/reports")} />
        <Row label="Blocked members" onPress={() => router.push("/blocked")} />
        <Row label="Send feedback" onPress={() => router.push("/feedback")} />
      </Group>

      <Group title="The rules">
        <Row label="Community rules" onPress={() => legal("community")} />
        <Row label="Terms" onPress={() => legal("terms")} />
        <Row label="Privacy" onPress={() => legal("privacy")} />
      </Group>

      <FormError message={error} />

      <Group>
        <Row label="Log out" onPress={signOut} />
        <Row label={busy === "delete" ? "Deleting…" : "Delete my account"} danger onPress={confirmDelete} />
      </Group>
    </ScrollView>
  );
}

function Group({ title, children }: { title?: string; children: React.ReactNode }) {
  return (
    <View style={styles.group}>
      {title ? <Text style={styles.groupTitle}>{title}</Text> : null}
      <View style={styles.card}>{children}</View>
    </View>
  );
}

function Row({ label, onPress, danger }: { label: string; onPress?: () => void; danger?: boolean }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [styles.row, pressed && { opacity: 0.6 }]}>
      <Text style={[styles.rowText, danger && { color: "#b42318" }]}>{label}</Text>
      {!danger ? <Text style={styles.chevron}>›</Text> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.paper },
  content: { padding: 16, paddingBottom: 48 },
  group: { marginBottom: 24 },
  groupTitle: { fontSize: 13, fontWeight: "700", letterSpacing: 0.5, color: colors.inkFaint, textTransform: "uppercase", marginBottom: 8, marginLeft: 4 },
  note: { paddingHorizontal: 16, paddingTop: 12 },
  card: { backgroundColor: colors.surface, borderRadius: 16, borderWidth: 1, borderColor: "#e3e9e4", overflow: "hidden" },
  row: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 16, paddingVertical: 15, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: "#e3e9e4" },
  rowText: { fontSize: 17, color: colors.ink },
  chevron: { fontSize: 22, color: colors.inkFaint },
});
