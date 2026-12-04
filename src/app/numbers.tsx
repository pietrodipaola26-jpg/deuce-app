import { ActivityIndicator, RefreshControl, ScrollView, StyleSheet, View } from "react-native";

import { pieces } from "@/components/org-pieces";
import { Text } from "@/components/text";
import { colors } from "@/constants/theme";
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

  if (!mod) return <Text style={[pieces.empty, { padding: 24 }]}>This is for moderators.</Text>;
  if (q.isPending) return <ActivityIndicator style={{ marginTop: 60 }} color={colors.inkFaint} />;
  if (q.error || !q.data) return <Text style={[pieces.empty, { padding: 24 }]}>{q.error?.message ?? "Nothing to show."}</Text>;
  const { metrics: n, hosts, courts, errors, funnel, pairings } = q.data;

  return (
    <ScrollView style={pieces.page} contentContainerStyle={pieces.content} refreshControl={<RefreshControl {...pull} tintColor={colors.inkFaint} />}>
      <Text style={pieces.eyebrow}>Private</Text>
      <Text style={pieces.title}>The numbers</Text>
      <Text style={pieces.lead}>
        Nobody else can open this. Weeks run Monday to Sunday in Milan time. Moderator accounts are not counted as members.
      </Text>

      <Text style={pieces.heading}>What is broken</Text>
      {errors.length === 0 ? (
        <Text style={[pieces.soft, { marginTop: 8 }]}>Nothing recorded.</Text>
      ) : (
        errors.map((e) => (
          <View key={`${e.route}-${e.message}`} style={pieces.card}>
            <View style={s.row}>
              <Text style={[pieces.orgName, { flex: 1 }]}>{e.route}</Text>
              <Text style={[pieces.orgName, { color: colors.warn }]}>{e.occurrences}x</Text>
            </View>
            <Text style={pieces.soft}>{e.message}</Text>
            <Text style={pieces.small}>
              {e.source === "client" ? "In the browser" : "On the server"}
              {e.route_type ? `, ${e.route_type}` : ""}. Last {formatAgo(e.last_seen)}.
            </Text>
          </View>
        ))
      )}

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

      <Text style={pieces.heading}>From a visit to a second game</Text>
      <Text style={pieces.small}>By the week the account was created, newest first.</Text>
      {funnel.map((w) => (
        <View key={w.week_start} style={pieces.card}>
          <Text style={pieces.orgName}>Week of {formatDayMonth(w.week_start)}</Text>
          <Text style={pieces.small}>
            {w.landing_views} visits · {w.signup_views} sign up page · {w.codes_requested} codes ({w.codes_new} new)
          </Text>
          <Text style={pieces.soft}>
            {w.accounts} accounts → {w.code_entered} in → {w.onboarded} onboarded → {w.joined_a_game} joined → {w.played_one} played →{" "}
            <Text style={{ fontWeight: "700" }}>{w.played_two} twice</Text>
          </Text>
        </View>
      ))}

      <Text style={pieces.heading}>Games between people who had never played together</Text>
      <View style={pieces.panel}>
        {pairings.map((w, i) => (
          <View key={w.week_start} style={[s.line, i > 0 && pieces.rule]}>
            <Text style={pieces.soft}>Week of {formatDayMonth(w.week_start)}</Text>
            <Text style={pieces.orgName}>
              {w.games_with_a_new_pair} of {w.played_games}
            </Text>
          </View>
        ))}
      </View>

      <Text style={pieces.heading}>Who is hosting</Text>
      <Text style={pieces.small}>Played of posted. One name carrying everything is a hobby, not a network.</Text>
      <List rows={hosts.map((h) => ({ key: h.player_id, left: playerName(h), right: `${h.played} of ${h.games}` }))} empty="Nobody has hosted yet." />
      <Text style={pieces.heading}>Which courts get used</Text>
      <List rows={courts.map((c) => ({ key: `${c.name}-${c.area}`, left: c.name, sub: c.area, right: `${c.played} of ${c.games}` }))} empty="No games at any court yet." />
    </ScrollView>
  );
}

function Section({ title, note, children }: { title: string; note: string; children: React.ReactNode }) {
  return (
    <>
      <Text style={pieces.heading}>{title}</Text>
      <Text style={pieces.small}>{note}</Text>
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
      <Text style={pieces.small}>{label}</Text>
      <Text style={s.value}>{week ?? m?.all_time ?? "–"}</Text>
      {week != null ? (
        <Text style={[pieces.small, good === true && { color: colors.courtText }, good === false && { color: colors.warn }]}>
          last week {last ?? 0} · all time {m?.all_time ?? 0}
        </Text>
      ) : (
        <Text style={pieces.small}>now</Text>
      )}
    </View>
  );
}

function List({ rows, empty }: { rows: { key: string; left: string; sub?: string; right: string }[]; empty: string }) {
  if (rows.length === 0) return <Text style={[pieces.soft, { marginTop: 8 }]}>{empty}</Text>;
  return (
    <View style={pieces.panel}>
      {rows.map((r, i) => (
        <View key={r.key} style={[s.line, i > 0 && pieces.rule]}>
          <View style={{ flex: 1 }}>
            <Text style={pieces.soft}>{r.left}</Text>
            {r.sub ? <Text style={pieces.small}>{r.sub}</Text> : null}
          </View>
          <Text style={pieces.orgName}>{r.right}</Text>
        </View>
      ))}
    </View>
  );
}

const s = StyleSheet.create({
  row: { flexDirection: "row", gap: 8 },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 10, marginTop: 12 },
  tile: { width: "47%", backgroundColor: colors.surface, borderRadius: 14, borderWidth: 1, borderColor: colors.line, padding: 12, gap: 2 },
  value: { fontSize: 26, fontWeight: "700", color: colors.ink },
  line: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingVertical: 12, gap: 10 },
});
