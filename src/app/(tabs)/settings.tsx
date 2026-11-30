import { useQuery } from "@tanstack/react-query";
import { Link, router } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import { ScrollView, StyleSheet } from "react-native";

import { Group, InfoRow, Row } from "@/components/rows";
import { Text } from "@/components/text";
import { FormError, text } from "@/components/ui";
import { colors } from "@/constants/theme";
import { useMyData } from "@/lib/account";
import { env } from "@/lib/env";
import { formatDayMonth } from "@/lib/format";
import { supabase } from "@/lib/supabase";
import { useOpenReportCount } from "@/lib/moderation";
import { useSession } from "@/lib/session";

/**
 * SETTINGS: your profile, your record, your data, the rules, signing out, and
 * deleting the account, which the App Store requires to be in the app
 * (5.1.1(v)) and which the website's wording describes exactly.
 */
export default function Settings() {
  const { profile, session, signOut } = useSession();
  // Moderators only (M2); the database returns nothing to anybody else.
  const openReports = useOpenReportCount(!!profile?.is_moderator);
  const { error, busy, exportData, confirmDelete } = useMyData();
  // The consent record (the website's settings): when each promise was made.
  const record = useQuery({
    queryKey: ["consents", profile?.id],
    enabled: !!profile,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("profiles")
        .select("created_at, age_confirmed_at, terms_accepted_at")
        .eq("id", profile!.id)
        .single();
      if (error) throw new Error("We could not load your record.");
      return data;
    },
  });
  const when = (iso: string | null | undefined) => (iso ? formatDayMonth(iso) : "Not recorded");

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

      <Group title="Signed in as">
        <InfoRow label={session?.user.email ?? ""} />
        <Text style={[text.small, styles.note, { paddingBottom: 12 }]}>
          This address is how Deuce knows you are at Bocconi, and it is never shown to another player. There is no
          password on Deuce, so there is nothing here to change. You sign in with a code each time.
          {record.data?.created_at ? `\n\nMember since ${formatDayMonth(record.data.created_at)}` : ""}
        </Text>
      </Group>

      {/* A consent you cannot go and look at is one you cannot meaningfully withdraw. */}
      <Group title="What you agreed to">
        <InfoRow label="You confirmed you are 18 or over" value={when(record.data?.age_confirmed_at)} />
        <InfoRow label="You accepted the community rules and terms" value={when(record.data?.terms_accepted_at)} />
        <Text style={[text.small, styles.note, { paddingBottom: 12 }]}>
          If we change anything that matters, you are told in the app before it takes effect. Withdrawing consent means
          deleting your account, because there is no version of Deuce that works without these.
        </Text>
      </Group>

      <Group title="Your data">
        <Text style={[text.small, styles.note]}>
          Everything Deuce holds about you, as one file: your account, profile, games, messages, ratings you gave,
          reports you filed, alerts and feedback. Ratings you received come as your average, because each one is
          anonymous.
        </Text>
        <Row label={busy === "export" ? "Building your file…" : "Download my data"} onPress={exportData} />
      </Group>

      {profile?.is_moderator ? (
        <Group title="Moderation">
          <Row label={openReports.data ? `Reports and feedback · ${openReports.data} open` : "Reports and feedback"} onPress={() => router.push("/moderator")} />
          <Row label="The numbers" onPress={() => router.push("/numbers")} />
        </Group>
      ) : null}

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

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.paper },
  content: { padding: 16, paddingBottom: 48 },
  note: { paddingHorizontal: 16, paddingTop: 12 },
});
