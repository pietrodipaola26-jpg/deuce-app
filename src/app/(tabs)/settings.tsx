import { useQuery } from "@tanstack/react-query";
import { router, Tabs } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import * as Notifications from "expo-notifications";
import { useEffect } from "react";
import { AppState, Linking, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Avatar } from "@/components/avatar";
import { ConfirmDelete } from "@/components/confirm-delete";
import { Group, InfoRow, Row } from "@/components/rows";
import { StatusChip } from "@/components/status-chip";
import { Text } from "@/components/text";
import { FormError, text } from "@/components/ui";
import { LEVELS } from "@/constants/levels";
import { colors } from "@/constants/theme";
import { PLAYER_DELETE, useMyData } from "@/lib/account";
import { env } from "@/lib/env";
import { formatDayMonth, playerName } from "@/lib/format";
import { useOpenReportCount } from "@/lib/moderation";
import { useOrganisations } from "@/lib/organisations";
import { usePlayer } from "@/lib/players";
import { useSession } from "@/lib/session";
import { supabase } from "@/lib/supabase";

/**
 * ME: who you are and your record at the top, on night; then your profile, your
 * data, the rules, signing out, and deleting the account, which the App Store
 * requires to be in the app (5.1.1(v)) and which the website's wording
 * describes exactly. The numbers at the top are your own, so all of them show.
 */
export default function Settings() {
  const { profile, session, signOut } = useSession();
  const insets = useSafeAreaInsets();
  const me = usePlayer(profile?.id);
  const organisations = useOrganisations(profile?.id);
  // Moderators only (M2); the database returns nothing to anybody else.
  const openReports = useOpenReportCount(!!profile?.is_moderator);
  const { error, busy, exportData, asking, confirmDelete, closeDelete, deleteAccount } = useMyData();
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

  const p = me.data?.profile;
  const s = me.data?.stats;
  const memberOf = (organisations.data ?? []).filter((o) => o.my_status === "member").length;
  const level = (v: number | null | undefined) => (v == null ? null : `${LEVELS.find((l) => l.value === v)?.name ?? ""} ${v}`);
  const joined = [p?.programme, p?.languages?.length ? `plays in ${p.languages.join(" and ")}` : null].filter(Boolean).join(" · ");
  const about = joined ? joined[0].toUpperCase() + joined.slice(1) : "";
  const rated = (s?.rating_count ?? 0) > 0;
  // Asked again when the app comes back from iOS Settings, so the change shows.
  const notifications = useQuery({
    queryKey: ["notification-permission"],
    queryFn: async () => (await Notifications.getPermissionsAsync()).granted,
  });
  const recheck = notifications.refetch;
  useEffect(() => {
    const sub = AppState.addEventListener("change", (next) => {
      if (next === "active") void recheck();
    });
    return () => sub.remove();
  }, [recheck]);

  return (
    <>
      <ScrollView style={styles.page} contentContainerStyle={{ paddingBottom: 120 }}>
        <Tabs.Screen options={{ headerShown: false }} />
        <View style={[styles.hero, { paddingTop: insets.top + 14 }]}>
          <View style={styles.heroTop}>
            {profile ? <Avatar person={profile} size={76} /> : <View style={{ height: 76 }} />}
            <Pressable
              accessibilityRole="button"
              onPress={() => router.push("/profile")}
              style={({ pressed }) => [styles.edit, pressed && { opacity: 0.7 }]}
            >
              <Text style={styles.editText}>Edit profile</Text>
            </Pressable>
          </View>
          <Text style={styles.name} accessibilityRole="header">
            {profile ? playerName(profile) : ""}
          </Text>
          {about ? <Text style={styles.about}>{about}</Text> : null}
          {level(p?.tennis_level) || level(p?.padel_level) ? (
            <View style={styles.tags}>
              {level(p?.tennis_level) ? <StatusChip label={`Tennis · ${level(p?.tennis_level)}`} tone="live" /> : null}
              {level(p?.padel_level) ? <Text style={styles.darkTag}>Padel · {level(p?.padel_level)}</Text> : null}
            </View>
          ) : null}
          <View style={styles.stats}>
            <Stat value={String(s?.games_played ?? 0)} label="games played" />
            <Stat value={s?.reliability == null ? "New" : `${s.reliability}%`} label="turned up" />
            <Stat value={rated ? Number(s?.rating).toFixed(1) : "New"} label={rated ? "from players" : "not rated yet"} />
          </View>
        </View>

        <View style={styles.body}>
          <Group title="You">
            {/* iOS keeps the switch; this shows where it stands and goes there. */}
            <Row
              icon="bell"
              label="Notifications"
              detail={notifications.data === undefined ? undefined : notifications.data ? "On" : "Off"}
              onPress={() => Linking.openSettings()}
            />
            {profile ? (
              <Row
                icon="chart.bar"
                label="My record, as others see it"
                onPress={() => router.push({ pathname: "/players/[id]", params: { id: profile.id } })}
              />
            ) : null}
            <Row
              icon="flag"
              label="Organisations"
              detail={memberOf > 0 ? String(memberOf) : undefined}
              onPress={() => router.push("/organisations")}
            />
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
            <Row icon="arrow.down.doc" label={busy === "export" ? "Building your file…" : "Download my data"} onPress={exportData} />
          </Group>

          {profile?.is_moderator ? (
            <Group title="Moderation">
              <Row
                icon="tray"
                label={openReports.data ? `Reports and feedback · ${openReports.data} open` : "Reports and feedback"}
                onPress={() => router.push("/moderator")}
              />
              <Row icon="chart.line.uptrend.xyaxis" label="The numbers" onPress={() => router.push("/numbers")} />
            </Group>
          ) : null}

          <Group title="Safety">
            <Row icon="exclamationmark.bubble" label="Report a player" onPress={() => router.push("/reports")} />
            <Row icon="nosign" label="Blocked members" onPress={() => router.push("/blocked")} />
            <Row icon="checkmark.shield" label="Community rules" onPress={() => legal("community")} />
          </Group>

          <Group title="Help">
            <Row icon="bubble.left" label="Send feedback" onPress={() => router.push("/feedback")} />
            <Row icon="doc.text" label="Terms" onPress={() => legal("terms")} />
            <Row icon="lock" label="Privacy" onPress={() => legal("privacy")} />
          </Group>

          <FormError message={error} />

          <Group title="Account">
            <Row label="Log out" onPress={signOut} />
            <Row label={busy === "delete" ? "Deleting…" : "Delete my account"} danger onPress={confirmDelete} />
          </Group>

          <Text style={[text.small, styles.signedIn]}>Signed in as {session?.user.email ?? ""}</Text>
          <Text style={[text.small, styles.signedInNote]}>
            This address is how Deuce knows you are at Bocconi, and it is never shown to another player. There is no
            password on Deuce, so there is nothing here to change. You sign in with a code each time.
            {record.data?.created_at ? ` Member since ${formatDayMonth(record.data.created_at)}.` : ""}
          </Text>
        </View>
      </ScrollView>
      {/* Outside the ScrollView: inside it, the page's ScrollView took the first
          tap on the sheet's buttons to close the keyboard. */}
      {asking ? <ConfirmDelete {...PLAYER_DELETE} onConfirm={deleteAccount} onClose={closeDelete} /> : null}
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
  page: { flex: 1, backgroundColor: colors.paper },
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
  about: { marginTop: 4, fontSize: 14, fontWeight: "500", color: colors.onBandSoft },
  tags: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 14 },
  darkTag: {
    fontSize: 12,
    fontWeight: "700",
    color: colors.onBand,
    backgroundColor: colors.bandRaised,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
    overflow: "hidden",
  },
  stats: { flexDirection: "row", gap: 8, marginTop: 20, paddingTop: 16, borderTopWidth: 1, borderTopColor: colors.bandLine },
  statValue: { fontFamily: "display", fontSize: 28, fontWeight: "800", letterSpacing: -1.1, color: colors.court },
  statLabel: { fontSize: 12, fontWeight: "600", color: colors.onBandSoft },
  body: { paddingHorizontal: 16, paddingTop: 22 },
  note: { paddingHorizontal: 16, paddingTop: 12 },
  signedIn: { textAlign: "center", marginTop: -8 },
  signedInNote: { textAlign: "center", marginTop: 6, paddingHorizontal: 12 },
});
