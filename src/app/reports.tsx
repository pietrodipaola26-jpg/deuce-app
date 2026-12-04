import { Link } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import { useCallback } from "react";
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, StyleSheet, View } from "react-native";

import { Avatar } from "@/components/avatar";
import { ShieldIcon } from "@/components/icons";
import { Text } from "@/components/text";
import { text } from "@/components/ui";
import { colors } from "@/constants/theme";
import { env } from "@/lib/env";
import { formatDayMonth, playerName } from "@/lib/format";
import { useScreenRefresh } from "@/lib/refresh";
import { useMyReports, usePlayedWith } from "@/lib/reports";
import { useSession } from "@/lib/session";

const STATUS_WORDS: Record<string, string> = {
  open: "With a moderator",
  actioned: "Upheld",
  dismissed: "Closed, no action",
};

const REASON_WORDS: Record<string, string> = {
  no_show: "Did not turn up",
  conduct: "Behaviour",
  safety: "Felt unsafe",
  spam: "Spam or soliciting",
  other: "Something else",
};

/**
 * REPORT A PLAYER, the website's page (Deuce-repo/src/app/(app)/report): for
 * the moment after leaving the court. Everybody the member has shared a game
 * with, each reportable, and what happened to the reports already sent, because
 * a report that disappears into silence teaches people not to send the next one.
 */
export default function Reports() {
  const { profile } = useSession();
  const people = usePlayedWith(profile?.id);
  const mine = useMyReports(profile?.id);
  const { refetch: refetchPeople } = people;
  const { refetch: refetchMine } = mine;
  const pull = useScreenRefresh(
    useCallback(() => Promise.all([refetchPeople(), refetchMine()]), [refetchPeople, refetchMine]),
  );

  return (
    <ScrollView
      style={styles.page}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl {...pull} tintColor={colors.inkFaint} />}
    >
      <Text style={styles.eyebrow}>Safety</Text>
      <Text style={styles.title} accessibilityRole="header">
        Report a player.
      </Text>
      <Text style={styles.lead}>
        Tell us about somebody you played with. It goes to a student moderator, it is confidential, and it is the thing
        that keeps this worth turning up to.
      </Text>

      <Text style={styles.heading}>Who are you reporting?</Text>
      {!people.data ? (
        <Waiting error={people.error} />
      ) : people.data.length === 0 ? (
        <View style={[styles.card, styles.empty]}>
          <Text style={styles.name}>You have not played with anybody yet.</Text>
          <Text style={text.body}>
            You can report somebody you have shared a game with, which is the only kind of report a moderator can
            actually check. If something is wrong before you have played, write to the moderators from the community
            rules page.
          </Text>
        </View>
      ) : (
        <>
          <Text style={[text.small, styles.note]}>Everybody you have shared a game with.</Text>
          <View style={styles.card}>
            {people.data.map((p, i) => (
              <Link
                key={p.id}
                href={{ pathname: "/report", params: { subjectId: p.id, gameId: p.lastGameId, name: playerName(p) } }}
                asChild
              >
                <Pressable accessibilityRole="button" accessibilityLabel={`Report ${playerName(p)}`}>
                  <View style={[styles.row, i > 0 && styles.rule]}>
                    <Avatar person={p} size={34} />
                    <View style={{ flex: 1 }}>
                      <Text style={styles.name}>{playerName(p)}</Text>
                      <Text style={text.small} numberOfLines={1}>
                        {p.lastGameLabel}
                      </Text>
                    </View>
                    <Text style={styles.action}>Report</Text>
                  </View>
                </Pressable>
              </Link>
            ))}
          </View>
        </>
      )}

      {mine.data && mine.data.length > 0 ? (
        <>
          <Text style={styles.heading}>What you have reported</Text>
          <Text style={[text.small, styles.note]}>Only you can see this list.</Text>
          <View style={styles.card}>
            {mine.data.map((r, i) => (
              <View key={r.id} style={[styles.row, i > 0 && styles.rule]}>
                <ShieldIcon size={16} color={colors.inkFaint} />
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={styles.name}>
                    {r.subject ? playerName(r.subject) : "A player"}
                    <Text style={styles.reason}> · {REASON_WORDS[r.reason] ?? r.reason}</Text>
                  </Text>
                  <Text style={text.small}>
                    {formatDayMonth(r.created_at)} · {STATUS_WORDS[r.status] ?? r.status}
                  </Text>
                </View>
              </View>
            ))}
          </View>
        </>
      ) : mine.isError ? (
        <Waiting error={mine.error} />
      ) : null}

      <Text style={[text.small, { marginTop: 24 }]}>
        You can also report somebody from the game itself, which is quicker and gives the moderator the game as context.
        The{" "}
        <Text
          style={text.link}
          accessibilityRole="link"
          onPress={() => void WebBrowser.openBrowserAsync(`${env.EXPO_PUBLIC_API_URL}/legal/community`)}
        >
          community rules
        </Text>{" "}
        say what we do about each kind of report.
      </Text>
    </ScrollView>
  );
}

function Waiting({ error }: { error: Error | null }) {
  return error ? (
    <Text style={[text.body, { marginTop: 12 }]}>{error.message}</Text>
  ) : (
    <ActivityIndicator style={{ marginTop: 16 }} color={colors.inkFaint} />
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.paper },
  content: { padding: 16, paddingBottom: 48 },
  eyebrow: { fontSize: 13, fontWeight: "700", letterSpacing: 0.5, color: colors.inkFaint, textTransform: "uppercase" },
  title: { marginTop: 8, fontFamily: "display", fontSize: 28, fontWeight: "700", letterSpacing: -0.5, color: colors.ink },
  lead: { marginTop: 10, fontSize: 16, lineHeight: 23, color: colors.inkSoft },
  heading: { marginTop: 28, fontFamily: "display", fontSize: 18, fontWeight: "700", color: colors.ink },
  note: { marginTop: 4 },
  card: { marginTop: 12, backgroundColor: colors.surface, borderRadius: 16, borderWidth: 1, borderColor: colors.line },
  empty: { padding: 16, gap: 8 },
  row: { flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 16, paddingVertical: 14 },
  rule: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.line },
  name: { fontSize: 15, fontWeight: "600", color: colors.ink },
  reason: { fontWeight: "400", color: colors.inkFaint },
  action: { fontSize: 15, fontWeight: "500", color: colors.courtText },
});
