import { router, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, StyleSheet, View } from "react-native";

import { Avatar } from "@/components/avatar";
import { StatusChip, type ChipTone } from "@/components/status-chip";
import { Text, TextInput } from "@/components/text";
import { Button, FormError, Segmented, text } from "@/components/ui";
import { colors, lift } from "@/constants/theme";
import { api, ApiError } from "@/lib/api";
import { formatDayMonth, formatFullDate, formatTime, playerName } from "@/lib/format";
import { useFeedback, useModeratorAction, useReports, type Report, type SubjectStats } from "@/lib/moderation";
import { useScreenRefresh } from "@/lib/refresh";
import { useSession } from "@/lib/session";

const REASON_WORDS: Record<string, string> = {
  no_show: "Did not turn up",
  conduct: "Behaviour",
  safety: "Felt unsafe",
  spam: "Spam or soliciting",
  other: "Something else",
};

/** Safety first in clay; the rest in grey. */
const REASON_TONE: Record<string, ChipTone> = { safety: "danger", conduct: "warn" };

const OUTCOMES = [
  { id: "warning", label: "Give a warning", tell: "They are told which rule and why." },
  { id: "ban", label: "Close the account", tell: "Immediate, and they are told why." },
  { id: "dismissed", label: "Dismiss", tell: "Only the reporter is told." },
] as const;

/**
 * THE MODERATOR'S QUEUE, the website's /moderator (00007, 00027, 00038): open
 * reports first, each with everything needed to decide, then the feedback
 * inbox, then past decisions with the reasons given. Opening it clears the
 * badge. Only reachable from Me for a moderator, and the database returns
 * nothing to anybody else.
 */
export default function Moderator() {
  const { profile } = useSession();
  const mod = !!profile?.is_moderator;
  const reports = useReports(mod);
  const feedback = useFeedback(mod);
  const action = useModeratorAction();
  const [tab, setTab] = useState<"open" | "feedback" | "decided">("open");
  const { refetch: r1 } = reports;
  const { refetch: r2 } = feedback;
  const pull = useScreenRefresh(useCallback(() => Promise.all([r1(), r2()]), [r1, r2]));

  useFocusEffect(
    useCallback(() => {
      if (mod) void api("POST", "/moderator/reports/seen").catch(() => undefined);
    }, [mod]),
  );

  if (!mod) return <Text style={[text.body, { padding: 24 }]}>This is for moderators.</Text>;

  const all = reports.data?.reports ?? [];
  const open = all.filter((r) => r.status === "open");
  const decided = all.filter((r) => r.status !== "open");
  const notes = feedback.data ?? [];
  const unread = notes.filter((f) => !f.read_at).length;
  const card = (r: Report) => (
    <ReportCard key={r.id} report={r} stats={r.subject ? reports.data?.stats.get(r.subject.id) : undefined} viewerId={profile!.id} />
  );

  return (
    <ScrollView style={styles.page} contentContainerStyle={styles.content} refreshControl={<RefreshControl {...pull} tintColor={colors.inkFaint} />}>
      <StatusChip label="Moderator" tone="ink" />
      <Text style={styles.title} accessibilityRole="header">
        {reports.isPending ? " " : open.length === 0 ? "Nothing waiting." : `${open.length} report${open.length === 1 ? "" : "s"} to look at.`}
      </Text>
      <Text style={styles.lead}>
        A report only appears on somebody&apos;s public record once you uphold it, which is what stops reporting being used
        as a weapon.
      </Text>

      <View style={{ marginTop: 18 }}>
        <Segmented
          value={tab}
          onChange={setTab}
          options={[
            { value: "open", label: open.length > 0 ? `Open · ${open.length}` : "Open" },
            { value: "feedback", label: unread > 0 ? `Feedback · ${unread}` : "Feedback" },
            { value: "decided", label: "Decided" },
          ]}
        />
      </View>

      {tab === "open" ? (
        <>
          {reports.isPending ? (
            <ActivityIndicator style={{ marginTop: 24 }} color={colors.inkFaint} />
          ) : open.length === 0 ? (
            <Text style={styles.none}>No open reports.</Text>
          ) : (
            open.map(card)
          )}
          <View style={styles.night}>
            <Text style={styles.nightTitle}>What each decision does</Text>
            <Text style={styles.nightText}>Warning. Counts on their public record. They are told which rule and your reason. The reporter is told too.</Text>
            <Text style={styles.nightText}>Close the account. Immediate and total. Both people are told.</Text>
            <Text style={styles.nightText}>Suspend, from the member&apos;s profile. Reversible: their upcoming games are cleared and you can lift it later.</Text>
            <Text style={styles.nightText}>Dismiss. Nothing on their record, and the subject is never told the report existed.</Text>
          </View>
        </>
      ) : tab === "feedback" ? (
        <>
          <Text style={[text.small, { marginTop: 14 }]}>What members sent from the feedback button, with the page they were on.</Text>
          {notes.length === 0 ? (
            <Text style={styles.none}>Nothing yet.</Text>
          ) : (
            notes.map((f) => (
              <View key={f.id} style={[styles.card, f.read_at ? { opacity: 0.7 } : null]}>
                <View style={styles.head}>
                  {!f.read_at ? <View style={styles.newDot} accessible accessibilityLabel="Unread" /> : null}
                  <Text style={[text.small, { flex: 1 }]}>
                    {f.author ? playerName(f.author) : "A deleted account"} · {formatFullDate(f.created_at)}, {formatTime(f.created_at)}
                    {f.page ? ` · ${f.page}` : ""}
                  </Text>
                </View>
                <Text style={styles.body}>{f.body}</Text>
                {!f.read_at ? (
                  <Text style={styles.link} onPress={() => action.mutate({ method: "POST", path: `/feedback/${f.id}/read` })}>
                    Mark as read
                  </Text>
                ) : null}
              </View>
            ))
          )}
        </>
      ) : (
        <>
          <Text style={[text.small, { marginTop: 14 }]}>What you decided before, and the reasons you gave.</Text>
          {decided.length === 0 ? <Text style={styles.none}>Nothing decided yet.</Text> : decided.map(card)}
        </>
      )}
    </ScrollView>
  );
}

function ReportCard({ report: r, stats, viewerId }: { report: Report; stats: SubjectStats | undefined; viewerId: string }) {
  const action = useModeratorAction();
  const [outcome, setOutcome] = useState<string>("");
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const open = r.status === "open";

  function resolve() {
    setError(null);
    action.mutate(
      { method: "POST", path: `/reports/${r.id}`, body: { outcome, note } },
      { onSuccess: (res) => setDone(res.message ?? "Done."), onError: (e) => setError(e instanceof ApiError ? e.message : "We could not save that decision.") },
    );
  }

  const subject = r.subject ? playerName(r.subject).split(" ")[0] : null;

  return (
    <View style={[styles.card, styles.report, open ? styles.reportOpen : null]}>
      <View style={styles.head}>
        <StatusChip label={REASON_WORDS[r.reason] ?? r.reason} tone={open ? (REASON_TONE[r.reason] ?? "plain") : "plain"} />
        <View style={{ flex: 1 }} />
        <Text style={text.small}>{formatDayMonth(r.created_at)}</Text>
      </View>
      {!open ? (
        <StatusChip label={r.outcome === "ban" ? "Account closed" : r.outcome === "warning" ? "Warning given" : "Dismissed"} tone="ink" />
      ) : null}
      {r.subject?.id === viewerId ? (
        <Text style={styles.warn}>
          This report is about you. You can still resolve it, and the decision is recorded under your name. Ask somebody else to look if you can.
        </Text>
      ) : null}

      <Pressable
        accessibilityRole="link"
        disabled={!r.subject}
        onPress={() => r.subject && router.push({ pathname: "/players/[id]", params: { id: r.subject.id } })}
      >
        <View style={styles.subject}>
          {r.subject ? <Avatar person={r.subject} size={42} /> : <View style={styles.ghost} />}
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={styles.name}>
              {r.subject ? playerName(r.subject) : "A deleted account"}
              {r.subject?.banned_at ? " · already closed" : ""}
            </Text>
            <Text style={text.small}>
              reported by {r.reporter ? playerName(r.reporter) : "a deleted account"}
              {r.reporter?.id === viewerId ? " (you)" : ""}
            </Text>
          </View>
        </View>
      </Pressable>
      <Text style={text.small}>
        {stats
          ? `${subject ?? "They"}: ${stats.games_played ?? 0} ${stats.games_played === 1 ? "game" : "games"} · ${stats.reliability === null ? "no record yet" : `${stats.reliability}% turned up`} · ${stats.reports ?? 0} upheld before`
          : "No record"}
      </Text>

      {r.detail ? <Text style={styles.quote}>“{r.detail}”</Text> : <Text style={text.small}>They did not add any detail.</Text>}

      {r.game ? (
        <Pressable accessibilityRole="link" onPress={() => router.push({ pathname: "/games/[id]", params: { id: r.game!.id } })}>
          <View style={styles.game}>
            <Text style={styles.gameName}>
              {r.game.sport === "tennis" ? "Tennis" : "Padel"} at {r.game.venue?.name}
            </Text>
            <Text style={text.small}>
              {formatFullDate(r.game.starts_at)}, {formatTime(r.game.starts_at)}
            </Text>
            <Text style={styles.link}>Open the game and its thread</Text>
          </View>
        </Pressable>
      ) : (
        <Text style={text.small}>Not attached to a game.</Text>
      )}

      {open && !done ? (
        <View style={styles.decide}>
          <Text style={styles.name}>What are you doing about it?</Text>
          {OUTCOMES.map((o) => {
            const on = outcome === o.id;
            return (
              <Pressable key={o.id} accessibilityRole="radio" accessibilityState={{ checked: on }} onPress={() => setOutcome(o.id)}>
                <View style={[styles.option, on && styles.optionOn]}>
                  <View style={[styles.radio, on && styles.radioOn]} />
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text style={styles.name}>{o.label}</Text>
                    <Text style={text.small}>{o.tell}</Text>
                  </View>
                </View>
              </Pressable>
            );
          })}
          <Text style={[styles.label, { marginTop: 6 }]}>Why</Text>
          <Text style={text.small}>This exact text is sent to the people involved, so write it to them.</Text>
          <TextInput value={note} onChangeText={setNote} multiline maxLength={1000} style={styles.input} placeholderTextColor={colors.inkFaint} />
          <FormError message={error} />
          <Button variant="ink" label="Resolve this report" onPress={resolve} pending={action.isPending} disabled={!outcome} />
        </View>
      ) : !open ? (
        <View style={styles.decide}>
          <Text style={styles.body}>{r.resolution_note}</Text>
          {r.resolved_at ? <Text style={text.small}>Resolved {formatDayMonth(r.resolved_at)}</Text> : null}
        </View>
      ) : null}
      {done ? <Text style={styles.done}>{done}</Text> : null}
    </View>
  );
}


const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.paper },
  content: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 48 },
  title: { marginTop: 12, fontFamily: "display", fontSize: 32, lineHeight: 34, fontWeight: "800", letterSpacing: -1.3, color: colors.ink },
  lead: { marginTop: 10, fontSize: 15, lineHeight: 22, fontWeight: "500", color: colors.inkSoft },
  none: { marginTop: 18, fontSize: 15, lineHeight: 22, fontWeight: "500", color: colors.inkSoft },
  card: { marginTop: 14, backgroundColor: colors.surface, borderRadius: 22, padding: 16, gap: 12, ...lift },
  report: { borderTopWidth: 5, borderTopColor: colors.edge },
  reportOpen: { borderTopColor: colors.clay },
  head: { flexDirection: "row", alignItems: "center", gap: 8 },
  newDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.clay },
  subject: { flexDirection: "row", alignItems: "center", gap: 12 },
  ghost: { width: 42, height: 42, borderRadius: 21, backgroundColor: colors.chip },
  name: { fontSize: 15, fontWeight: "700", color: colors.ink },
  label: { fontSize: 13, fontWeight: "700", color: colors.ink },
  body: { fontSize: 15, lineHeight: 22, fontWeight: "500", color: colors.ink },
  quote: { fontSize: 15, lineHeight: 22, fontWeight: "500", color: colors.ink, backgroundColor: colors.paper, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 12 },
  warn: { fontSize: 13, lineHeight: 18, fontWeight: "600", color: colors.warn, backgroundColor: colors.warnWash, borderRadius: 14, padding: 12 },
  game: { backgroundColor: colors.paper, borderRadius: 14, padding: 12, gap: 2 },
  gameName: { fontSize: 14, fontWeight: "700", color: colors.ink },
  link: { marginTop: 4, fontSize: 14, fontWeight: "700", color: colors.courtText, textDecorationLine: "underline" },
  decide: { borderTopWidth: 1, borderTopColor: colors.line, paddingTop: 14, gap: 8 },
  option: { flexDirection: "row", alignItems: "center", gap: 12, borderWidth: 1.5, borderColor: colors.rule, borderRadius: 18, padding: 12 },
  optionOn: { borderColor: colors.ink, borderWidth: 2 },
  radio: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: colors.edge },
  radioOn: { borderWidth: 7, borderColor: colors.ink },
  input: {
    minHeight: 90,
    borderWidth: 1.5,
    borderColor: colors.rule,
    borderRadius: 18,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 15,
    color: colors.ink,
    textAlignVertical: "top",
    backgroundColor: colors.surface,
  },
  done: { fontSize: 14, color: colors.courtText, fontWeight: "700" },
  night: { marginTop: 22, backgroundColor: colors.band, borderRadius: 24, padding: 18, gap: 8 },
  nightTitle: { fontSize: 15, fontWeight: "700", color: colors.onBand },
  nightText: { fontSize: 14, lineHeight: 20, fontWeight: "500", color: colors.onBandSoft },
});
