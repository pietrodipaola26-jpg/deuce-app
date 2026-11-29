import { useQuery } from "@tanstack/react-query";
import { Link, Stack, useLocalSearchParams } from "expo-router";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

import { text } from "@/components/ui";
import { LEVELS } from "@/constants/levels";
import { colors } from "@/constants/theme";
import { playerName } from "@/lib/format";
import { useSession } from "@/lib/session";
import { supabase } from "@/lib/supabase";

/**
 * A PLAYER'S RECORD, the thing that makes playing with a stranger reasonable.
 *
 * The profile and player_stats are read through Supabase, and the database
 * decides which numbers another member may see (00037): the rating and games
 * played to everybody, the rest only to the player themself. Somebody with no
 * history shows as new, not as perfect.
 */
export default function Player() {
  const { id, gameId } = useLocalSearchParams<{ id: string; gameId?: string }>();
  const { profile: me } = useSession();
  const isMe = me?.id === id;

  const player = useQuery({
    queryKey: ["player", id],
    queryFn: async () => {
      const [{ data: profile }, { data: stats }] = await Promise.all([
        supabase
          .from("profiles")
          .select("id, first_name, last_name, tennis_level, padel_level, languages, programme, study_year, bio")
          .eq("id", id)
          .maybeSingle(),
        supabase.from("player_stats").select("*").eq("player_id", id).maybeSingle(),
      ]);
      return { profile, stats };
    },
  });

  if (player.isPending) return <ActivityIndicator style={{ marginTop: 60 }} color={colors.inkFaint} />;
  const p = player.data?.profile;
  const s = player.data?.stats;
  if (!p) {
    return (
      <View style={{ padding: 24 }}>
        <Text style={text.body}>This player is not here any more.</Text>
      </View>
    );
  }

  const level = (v: number | null) => (v == null ? null : `${v} ${LEVELS.find((l) => l.value === v)?.name ?? ""}`);
  const rated = (s?.rating_count ?? 0) > 0;
  const restricted = s != null && s.no_shows === null;

  return (
    <ScrollView style={styles.page} contentContainerStyle={styles.content}>
      <Stack.Screen options={{ title: "" }} />
      <View style={styles.avatar}>
        <Text style={styles.avatarText}>{(p.first_name?.[0] ?? "") + (p.last_name?.[0] ?? "")}</Text>
      </View>
      <Text style={styles.name}>{playerName(p)}</Text>
      {p.programme || p.study_year ? (
        <Text style={[text.body, { textAlign: "center" }]}>{[p.programme, p.study_year].filter(Boolean).join(", ")}</Text>
      ) : null}

      <View style={styles.tiles}>
        <Tile value={rated ? `★ ${Number(s?.rating).toFixed(1)}` : "New"} label={rated ? `Rating · ${s?.rating_count} rated` : "Not rated yet"} />
        <Tile value={String(s?.games_played ?? 0)} label="Games played" />
        {!restricted ? (
          <>
            <Tile value={s?.reliability == null ? "New" : `${s.reliability}%`} label={s?.reliability == null ? "No games yet" : "Turned up"} />
            <Tile value={String(s?.no_shows ?? 0)} label="Missed games" />
            <Tile value={String(s?.late_withdrawals ?? 0)} label="Left late" />
            <Tile value={String(s?.reports ?? 0)} label="Reports" />
          </>
        ) : null}
      </View>

      <View style={styles.facts}>
        {level(p.tennis_level) ? <Fact label="Tennis" value={level(p.tennis_level)!} /> : null}
        {level(p.padel_level) ? <Fact label="Padel" value={level(p.padel_level)!} /> : null}
        {p.languages.length > 0 ? <Fact label="Plays in" value={p.languages.join(", ")} /> : null}
      </View>

      {p.bio ? <Text style={[text.body, { marginTop: 20 }]}>{p.bio}</Text> : null}

      {!isMe ? (
        <Link href={{ pathname: "/report", params: { subjectId: p.id, gameId: gameId ?? "", name: playerName(p) } }} asChild>
          <Pressable accessibilityRole="button" style={{ marginTop: 32 }}>
            <Text style={styles.report}>Report {p.first_name ?? "this player"}</Text>
          </Pressable>
        </Link>
      ) : null}
    </ScrollView>
  );
}

function Tile({ value, label }: { value: string; label: string }) {
  return (
    <View style={styles.tile}>
      <Text style={styles.tileValue}>{value}</Text>
      <Text style={styles.tileLabel}>{label}</Text>
    </View>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.fact}>
      <Text style={styles.factLabel}>{label}</Text>
      <Text style={styles.factValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.paper },
  content: { padding: 20, paddingBottom: 48, alignItems: "stretch" },
  avatar: { alignSelf: "center", width: 72, height: 72, borderRadius: 36, backgroundColor: colors.band, alignItems: "center", justifyContent: "center" },
  avatarText: { color: colors.court, fontWeight: "800", fontSize: 26 },
  name: { marginTop: 12, textAlign: "center", fontSize: 26, fontWeight: "700", color: colors.ink },
  tiles: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 24 },
  tile: { flexGrow: 1, flexBasis: "30%", backgroundColor: colors.surface, borderRadius: 16, borderWidth: 1, borderColor: "#e3e9e4", padding: 12 },
  tileValue: { fontSize: 20, fontWeight: "800", color: colors.ink },
  tileLabel: { fontSize: 12, color: colors.inkFaint, marginTop: 2 },
  facts: { marginTop: 20, backgroundColor: colors.surface, borderRadius: 16, borderWidth: 1, borderColor: "#e3e9e4", paddingHorizontal: 16 },
  fact: { flexDirection: "row", justifyContent: "space-between", gap: 12, paddingVertical: 12, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: "#dfe6e1" },
  factLabel: { fontSize: 15, color: colors.inkFaint },
  factValue: { flexShrink: 1, textAlign: "right", fontSize: 15, fontWeight: "600", color: colors.ink },
  report: { textAlign: "center", fontSize: 15, color: colors.inkFaint, textDecorationLine: "underline" },
});
