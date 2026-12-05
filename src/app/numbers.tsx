import { ActivityIndicator, RefreshControl, ScrollView, StyleSheet, View } from "react-native";

import { StatusChip } from "@/components/status-chip";
import { Text } from "@/components/text";
import { text } from "@/components/ui";
import { colors, lift } from "@/constants/theme";
import { formatAgo, formatDayMonth, playerName } from "@/lib/format";
import { useNumbers, type Metric } from "@/lib/moderation";
import { useScreenRefresh } from "@/lib/refresh";
import { useSession } from "@/lib/session";

/**
 * THE NUMBERS, the website's /numbers on a phone: what is broken first, then
 * supply, demand, health and organisers, each figure with last week beside it,
 * then the funnel, new pairings, hosts and courts. Every read is a database
 * function that refuses anybody but a moderator.
 */
export default function Numbers() {
  const { profile } = useSession();
  const mod = !!profile?.is_moderator;
  const q = useNumbers(mod);
  const pull = useScreenRefresh(q.refetch);

  if (!mod) return <Text style={[text.body, { padding: 24 }]}>This is for moderators.</Text>;
  if (q.isPending) return <ActivityIndicator style={{ marginTop: 60 }} color={colors.inkFaint} />;
  if (q.error || !q.data) return <Text style={[text.body, { padding: 24 }]}>{q.error?.message ?? "Nothing to show."}</Text>;
  const { metrics: n, hosts, courts, errors, funnel, pairings } = q.data;

  return (
    <ScrollView style={s.page} contentContainerStyle={s.content} refreshControl={<RefreshControl {...pull} tintColor={colors.inkFaint} />}>
      <StatusChip label="Private" tone="ink" />
      <Text style={s.title} accessibilityRole="header">
        The numbers
      </Text>
      <Text style={s.lead}>
        Nobody else can open this. Weeks run Monday to Sunday in Milan time. Moderator accounts are not counted as members.
      </Text>

      {/* What is broken comes first, on night, so it cannot be scrolled past. */}
      <View style={s.night}>
        <View style={s.row}>
          <Text style={[text.eyebrow, { flex: 1, color: colors.onBandSoft }]}>What is broken</Text>
          {errors.length > 0 ? (
            <Text style={s.count}>
              {errors.length} to look at
            </Text>
          ) : null}
        </View>
        {errors.length === 0 ? (
          <Text style={s.nightText}>Nothing recorded.</Text>
        ) : (
          errors.map((e) => (
            <View key={`${e.route}-${e.message}`} style={s.error}>
              <View style={s.dot} />
              <View style={{ flex: 1, gap: 3 }}>
                <View style={s.row}>
                  <Text style={[s.nightStrong, { flex: 1 }]}>{e.route}</Text>
                  <Text style={[s.nightStrong, { color: colors.court }]}>{e.occurrences}x</Text>
                </View>
                <Text style={s.nightText}>{e.message}</Text>
                <Text style={s.nightSmall}>
                  {e.source === "client" ? "In the browser" : "On the server"}
                  {e.route_type ? `, ${e.route_type}` : ""}. Last {formatAgo(e.last_seen)}.
                </Text>
              </View>
            </View>
          ))
        )}
      </View>

      <Section title="Supply" note="A feed with no games in it is the only way this fails.">
        <Stat m={n.get("games_created")} label="Games posted" />
        <Stat m={n.get("games_played")} label="Games played" />
        <Stat m={n.get("awaiting_confirmation")} label="Being answered" />
        <Stat m={n.get("games_cancelled")} label="Cancelled" invert />
        <Stat m={n.get("hosts")} label="People hosting" />
      </Section>
      <Section title="Demand" note="A game nobody joins is the next way.">
        <Stat m={n.get("joins")} label="Seats taken" />
        <Stat m={n.get("games_filled")} label="Games that filled" />
        <Stat m={n.get("games_unfilled")} label="Did not fill" invert />
        <Stat m={n.get("views")} label="Game pages opened" />
        <Stat m={n.get("waiting_now")} label="Waiting right now" />
        <Stat m={n.get("median_minutes_to_fill")} label="Median minutes to fill" invert />
      </Section>
      <Section title="Health" note="Only worth reading once the two above are moving.">
        <Stat m={n.get("signups")} label="Signed up" />
        <Stat m={n.get("onboarded")} label="Finished onboarding" />
        <Stat m={n.get("played_once")} label="Played once" />
        <Stat m={n.get("played_twice")} label="Played twice" />
        <Stat m={n.get("messages")} label="Messages sent" />
        <Stat m={n.get("no_shows")} label="No shows" invert />
        <Stat m={n.get("late_withdrawals")} label="Left inside 3h" invert />
        <Stat m={n.get("safety_exits")} label="Safety exits" />
      </Section>
      <Section title="Organisers" note="Not counted in the player numbers above.">
        <Stat m={n.get("organisers")} label="Organisers" />
        <Stat m={n.get("events_posted")} label="Events posted" />
        <Stat m={n.get("event_games")} label="Event games posted" />
        <Stat m={n.get("event_games_played")} label="Event games played" />
        <Stat m={n.get("members")} label="Memberships" />
      </Section>

      <Text style={s.heading}>From a visit to a second game</Text>
      <Text style={text.small}>By the week the account was created, newest first.</Text>
      {funnel.map((w) => (
        <View key={w.week_start} style={s.card}>
          <Text style={s.strong}>Week of {formatDayMonth(w.week_start)}</Text>
          <Text style={text.small}>
            {w.landing_views} visits · {w.signup_views} sign up page · {w.codes_requested} codes ({w.codes_new} new)
          </Text>
          <Text style={s.soft}>
            {w.accounts} accounts → {w.code_entered} in → {w.onboarded} onboarded → {w.joined_a_game} joined → {w.played_one} played →{" "}
            <Text style={{ fontWeight: "800", color: colors.ink }}>{w.played_two} twice</Text>
          </Text>
        </View>
      ))}

      <Text style={s.heading}>Games between people who had never played together</Text>
      <View style={s.panel}>
        {pairings.map((w, i) => (
          <View key={w.week_start} style={[s.line, i > 0 && s.rule]}>
            <Text style={s.soft}>Week of {formatDayMonth(w.week_start)}</Text>
            <Text style={s.strong}>
              {w.games_with_a_new_pair} of {w.played_games}
            </Text>
          </View>
        ))}
      </View>

      <Text style={s.heading}>Who is hosting</Text>
      <Text style={text.small}>Played of posted. One name carrying everything is a hobby, not a network.</Text>
      <List rows={hosts.map((h) => ({ key: h.player_id, left: playerName(h), right: `${h.played} of ${h.games}` }))} empty="Nobody has hosted yet." />
      <Text style={s.heading}>Which courts get used</Text>
      <List rows={courts.map((c) => ({ key: `${c.name}-${c.area}`, left: c.name, sub: c.area, right: `${c.played} of ${c.games}` }))} empty="No games at any court yet." />
    </ScrollView>
  );
}

function Section({ title, note, children }: { title: string; note: string; children: React.ReactNode }) {
  return (
    <>
      <Text style={s.heading}>{title}</Text>
      <Text style={text.small}>{note}</Text>
      <View style={s.grid}>{children}</View>
    </>
  );
}

/** A figure, this week against last week when the metric is an event; all time below. */
function Stat({ m, label, invert }: { m: Metric | undefined; label: string; invert?: boolean }) {
  const week = m?.this_week;
  const last = m?.last_week;
  const up = week != null && last != null && week !== last ? week > last : null;
  const good = up === null ? null : invert ? !up : up;
  return (
    <View style={s.tile}>
      <Text style={s.tileLabel}>{label}</Text>
      <Text style={s.value}>{week ?? m?.all_time ?? "–"}</Text>
      {week != null ? (
        <Text style={[s.tileNote, good === true && { color: colors.courtText }, good === false && { color: colors.danger }]}>
          last week {last ?? 0} · all time {m?.all_time ?? 0}
        </Text>
      ) : (
        <Text style={s.tileNote}>now</Text>
      )}
    </View>
  );
}

function List({ rows, empty }: { rows: { key: string; left: string; sub?: string; right: string }[]; empty: string }) {
  if (rows.length === 0) return <Text style={[s.soft, { marginTop: 10 }]}>{empty}</Text>;
  return (
    <View style={s.panel}>
      {rows.map((r, i) => (
        <View key={r.key} style={[s.line, i > 0 && s.rule]}>
          <View style={{ flex: 1 }}>
            <Text style={s.soft}>{r.left}</Text>
            {r.sub ? <Text style={text.small}>{r.sub}</Text> : null}
          </View>
          <Text style={s.strong}>{r.right}</Text>
        </View>
      ))}
    </View>
  );
}

const s = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.paper },
  content: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 48 },
  title: { marginTop: 12, fontFamily: "display", fontSize: 32, lineHeight: 34, fontWeight: "800", letterSpacing: -1.3, color: colors.ink },
  lead: { marginTop: 10, fontSize: 15, lineHeight: 22, fontWeight: "500", color: colors.inkSoft },
  heading: { marginTop: 30, marginBottom: 4, fontFamily: "display", fontSize: 22, fontWeight: "800", letterSpacing: -0.8, color: colors.ink },
  row: { flexDirection: "row", alignItems: "center", gap: 8 },
  night: { marginTop: 20, backgroundColor: colors.band, borderRadius: 24, padding: 18, gap: 12 },
  count: {
    fontSize: 12,
    fontWeight: "700",
    color: colors.ink,
    backgroundColor: colors.clay,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
    overflow: "hidden",
  },
  error: { flexDirection: "row", gap: 10, alignItems: "flex-start" },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.clay, marginTop: 6 },
  nightStrong: { fontSize: 14, fontWeight: "700", color: colors.onBand },
  nightText: { fontSize: 14, lineHeight: 20, fontWeight: "500", color: colors.onBandSoft },
  nightSmall: { fontSize: 12, fontWeight: "500", color: colors.muted },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 10, marginTop: 12 },
  tile: { width: "48%", flexGrow: 1, backgroundColor: colors.surface, borderRadius: 20, padding: 14, gap: 2, ...lift },
  tileLabel: { fontSize: 12, fontWeight: "700", color: colors.inkFaint },
  value: { fontFamily: "display", fontSize: 30, fontWeight: "800", letterSpacing: -1.2, color: colors.ink },
  tileNote: { fontSize: 12, fontWeight: "600", color: colors.inkFaint },
  card: { marginTop: 12, backgroundColor: colors.surface, borderRadius: 20, padding: 16, gap: 6, ...lift },
  panel: { marginTop: 12, backgroundColor: colors.surface, borderRadius: 20, paddingHorizontal: 16, ...lift },
  line: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingVertical: 13, gap: 10 },
  rule: { borderTopWidth: 1, borderTopColor: colors.line },
  strong: { fontSize: 15, fontWeight: "700", color: colors.ink },
  soft: { fontSize: 14, lineHeight: 20, fontWeight: "500", color: colors.inkSoft },
});
