import { router, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, StyleSheet, View } from "react-native";

import { Avatar } from "@/components/avatar";
import { pieces } from "@/components/org-pieces";
import { StatusChip } from "@/components/status-chip";
import { Text, TextInput } from "@/components/text";
import { Button, FormError } from "@/components/ui";
import { colors } from "@/constants/theme";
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
  const { refetch: r1 } = reports;
  const { refetch: r2 } = feedback;
  const pull = useScreenRefresh(useCallback(() => Promise.all([r1(), r2()]), [r1, r2]));

  useFocusEffect(
    useCallback(() => {
      if (mod) void api("POST", "/moderator/reports/seen").catch(() => undefined);
    }, [mod]),
  );

  if (!mod) return <Text style={[pieces.empty, { padding: 24 }]}>This is for moderators.</Text>;

  const all = reports.data?.reports ?? [];
  const open = all.filter((r) => r.status === "open");
  const decided = all.filter((r) => r.status !== "open");
  const unread = (feedback.data ?? []).filter((f) => !f.read_at).length;

  return (
    <ScrollView style={pieces.page} contentContainerStyle={pieces.content} refreshControl={<RefreshControl {...pull} tintColor={colors.inkFaint} />}>
      <Text style={pieces.eyebrow}>Moderation</Text>
      <Text style={pieces.title} accessibilityRole="header">
        {reports.isPending ? " " : open.length === 0 ? "Nothing waiting." : `${open.length} report${open.length === 1 ? "" : "s"} to look at.`}
      </Text>
      <Text style={pieces.lead}>
        A report only appears on somebody&apos;s public record once you uphold it, which is what stops reporting being used
        as a weapon.
      </Text>
      <View style={[pieces.card, { gap: 6 }]}>
        <Text style={pieces.orgName}>What each decision does</Text>
        <Text style={pieces.small}>Warning. Counts on their public record. They are told which rule and your reason. The reporter is told too.</Text>
        <Text style={pieces.small}>Close the account. Immediate and total. Both people are told.</Text>
        <Text style={pieces.small}>Suspend, from the member&apos;s profile. Reversible: their upcoming games are cleared and you can lift it later.</Text>
        <Text style={pieces.small}>Dismiss. Nothing on their record, and the subject is never told the report existed.</Text>
      </View>

      <Text style={pieces.heading}>Waiting</Text>
      {reports.isPending ? (
        <ActivityIndicator style={{ marginTop: 20 }} color={colors.inkFaint} />
      ) : open.length === 0 ? (
        <Text style={[pieces.soft, { marginTop: 8 }]}>No open reports.</Text>
      ) : (
        open.map((r) => <ReportCard key={r.id} report={r} stats={r.subject ? reports.data?.stats.get(r.subject.id) : undefined} viewerId={profile!.id} />)
      )}

      <Text style={pieces.heading}>Feedback{unread > 0 ? ` · ${unread} unread` : ""}</Text>
      <Text style={pieces.small}>What members sent from the feedback button, with the page they were on.</Text>
      {(feedback.data ?? []).length === 0 ? (
        <Text style={[pieces.soft, { marginTop: 8 }]}>Nothing yet.</Text>
      ) : (
        (feedback.data ?? []).map((f) => (
          <View key={f.id} style={[pieces.card, f.read_at ? { opacity: 0.7 } : null]}>
            <Text style={pieces.small}>
              {f.author ? playerName(f.author) : "A deleted account"} · {formatFullDate(f.created_at)}, {formatTime(f.created_at)}
              {f.page ? ` · ${f.page}` : ""}
            </Text>
            <Text style={[pieces.soft, { color: colors.ink }]}>{f.body}</Text>
            {!f.read_at ? (
              <Text style={styles.link} onPress={() => action.mutate({ method: "POST", path: `/feedback/${f.id}/read` })}>
                Mark as read
              </Text>
            ) : null}
          </View>
        ))
      )}

      {decided.length > 0 ? (
        <>
          <Text style={pieces.heading}>Decided</Text>
          <Text style={pieces.small}>What you decided before, and the reasons you gave.</Text>
          {decided.map((r) => (
            <ReportCard key={r.id} report={r} stats={r.subject ? reports.data?.stats.get(r.subject.id) : undefined} viewerId={profile!.id} />
          ))}
        </>
      ) : null}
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

  return (
    <View style={[pieces.card, !open && { opacity: 0.85 }]}>
      <View style={styles.head}>
        <StatusChip
          label={open ? "Open" : r.outcome === "ban" ? "Account closed" : r.outcome === "warning" ? "Warning given" : "Dismissed"}
          tone={open ? "live" : "plain"}
        />
        <Text style={[pieces.orgName, { flex: 1 }]}>{REASON_WORDS[r.reason] ?? r.reason}</Text>
        <Text style={pieces.small}>{formatDayMonth(r.created_at)}</Text>
      </View>
      {r.subject?.id === viewerId ? (
        <Text style={styles.warn}>
          This report is about you. You can still resolve it, and the decision is recorded under your name. Ask somebody else to look if you can.
        </Text>
      ) : null}

      <Text style={pieces.eyebrow}>Reported by</Text>
      <Person p={r.reporter} suffix={r.reporter?.id === viewerId ? " (you)" : ""} />
      <Text style={pieces.eyebrow}>About</Text>
      <Pressable disabled={!r.subject} onPress={() => r.subject && router.push({ pathname: "/players/[id]", params: { id: r.subject.id } })}>
        <Person p={r.subject} suffix={r.subject?.banned_at ? " · already closed" : ""} />
        <Text style={pieces.small}>
          {stats
            ? `${stats.games_played ?? 0} games · ${stats.reliability === null ? "no record yet" : `${stats.reliability}% turned up`} · ${stats.reports ?? 0} upheld before`
            : "No record"}
        </Text>
      </Pressable>

      {r.game ? (
        <Pressable onPress={() => router.push({ pathname: "/games/[id]", params: { id: r.game!.id } })} style={styles.game}>
          <Text style={pieces.soft}>
            <Text style={{ fontWeight: "600", color: colors.ink }}>
              {r.game.sport === "tennis" ? "Tennis" : "Padel"} at {r.game.venue?.name}
            </Text>
            {" · "}
            {formatFullDate(r.game.starts_at)}, {formatTime(r.game.starts_at)}
          </Text>
          <Text style={styles.link}>Open the game and its thread</Text>
        </Pressable>
      ) : (
        <Text style={pieces.small}>Not attached to a game.</Text>
      )}

      {r.detail ? <Text style={[pieces.soft, { fontStyle: "italic" }]}>“{r.detail}”</Text> : <Text style={pieces.small}>They did not add any detail.</Text>}

      {open && !done ? (
        <View style={styles.decide}>
          <Text style={pieces.orgName}>What are you doing about it?</Text>
          {OUTCOMES.map((o) => (
            <Pressable
              key={o.id}
              accessibilityRole="radio"
              accessibilityState={{ selected: outcome === o.id }}
              onPress={() => setOutcome(o.id)}
              style={[styles.option, outcome === o.id && styles.optionOn]}
            >
              <Text style={[pieces.orgName, outcome === o.id && { color: colors.courtText }]}>{o.label}</Text>
              <Text style={pieces.small}>{o.tell}</Text>
            </Pressable>
          ))}
          <Text style={[pieces.orgName, { marginTop: 6 }]}>Why</Text>
          <Text style={pieces.small}>This exact text is sent to the people involved, so write it to them.</Text>
          <TextInput value={note} onChangeText={setNote} multiline maxLength={1000} style={styles.input} placeholderTextColor={colors.inkFaint} />
          <FormError message={error} />
          <Button label="Resolve this report" onPress={resolve} pending={action.isPending} disabled={!outcome} />
        </View>
      ) : !open ? (
        <View style={styles.decide}>
          <Text style={pieces.soft}>{r.resolution_note}</Text>
          {r.resolved_at ? <Text style={pieces.small}>Resolved {formatDayMonth(r.resolved_at)}</Text> : null}
        </View>
      ) : null}
      {done ? <Text style={styles.done}>{done}</Text> : null}
    </View>
  );
}

function Person({ p, suffix }: { p: { first_name: string | null; last_name: string | null; tint: number } | null; suffix: string }) {
  return (
    <View style={styles.person}>
      {p ? <Avatar person={p} size={28} /> : null}
      <Text style={pieces.orgName}>
        {p ? playerName(p) : "A deleted account"}
        <Text style={{ fontWeight: "400", color: colors.inkFaint }}>{suffix}</Text>
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: "row", alignItems: "center", gap: 8 },
  warn: { fontSize: 13, lineHeight: 18, color: colors.warn, backgroundColor: colors.warnWash, borderRadius: 10, padding: 10 },
  person: { flexDirection: "row", alignItems: "center", gap: 8 },
  game: { backgroundColor: colors.paper, borderRadius: 12, padding: 10, gap: 4 },
  link: { fontSize: 14, fontWeight: "600", color: colors.courtText, textDecorationLine: "underline" },
  decide: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.line, paddingTop: 12, gap: 8 },
  option: { borderWidth: 2, borderColor: colors.line, borderRadius: 14, padding: 10, gap: 2 },
  optionOn: { borderColor: colors.courtText, backgroundColor: colors.courtWash },
  input: { minHeight: 80, borderWidth: 1, borderColor: colors.line, borderRadius: 12, padding: 12, fontSize: 15, color: colors.ink, textAlignVertical: "top", backgroundColor: colors.surface },
  done: { fontSize: 14, color: colors.courtText, fontWeight: "600" },
});
