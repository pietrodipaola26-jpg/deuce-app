import { useQuery } from "@tanstack/react-query";
import { Link, router, Stack, useLocalSearchParams } from "expo-router";
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, View } from "react-native";

import { Avatar } from "@/components/avatar";
import { ShieldIcon, StarIcon } from "@/components/icons";
import { Text } from "@/components/text";
import { Button, text } from "@/components/ui";
import { LEVELS } from "@/constants/levels";
import { colors } from "@/constants/theme";
import { ApiError } from "@/lib/api";
import { useSetBlock } from "@/lib/blocks";
import { SuspendControl } from "@/components/moderator-controls";
import { playerName } from "@/lib/format";
import { usePlayerOrganisations } from "@/lib/organisations";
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
  const block = useSetBlock();
  const memberships = usePlayerOrganisations(id);

  const player = useQuery({
    queryKey: ["player", id],
    queryFn: async () => {
      const [{ data: profile }, { data: stats }] = await Promise.all([
        supabase
          .from("profiles")
          .select("id, first_name, last_name, tint, tennis_level, padel_level, languages, programme, study_year, bio, suspended_at, suspended_reason, banned_at")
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
      <Text style={styles.eyebrow}>{isMe ? "This is you" : "Player"}</Text>
      <View style={{ alignSelf: "center" }}>
        <Avatar person={p} size={72} />
      </View>
      <Text style={styles.name}>{playerName(p)}</Text>
      {p.programme || p.study_year ? (
        <Text style={[text.body, { textAlign: "center" }]}>{[p.programme, p.study_year].filter(Boolean).join(", ")}</Text>
      ) : null}

      <View style={styles.tiles}>
        <Tile value={rated ? Number(s?.rating).toFixed(1) : "New"} star={rated} label={rated ? `Rating · ${s?.rating_count} ${s?.rating_count === 1 ? "game" : "games"} rated` : "Not rated yet"} />
        <Tile value={String(s?.games_played ?? 0)} label="Games played" />
        <Tile value={String(s?.games_hosted ?? 0)} label={s?.games_hosted === 1 ? "Game hosted" : "Games hosted"} />
        {!restricted ? (
          <>
            <Tile value={s?.reliability == null ? "New" : `${s.reliability}%`} label={s?.reliability == null ? "No games yet" : "Turned up"} />
            <Tile value={String(s?.no_shows ?? 0)} label={s?.no_shows === 1 ? "Missed game" : "Missed games"} />
            <Tile value={String(s?.late_withdrawals ?? 0)} label="Left late" />
            <Tile value={String(s?.reports ?? 0)} label={s?.reports === 1 ? "Report" : "Reports"} />
          </>
        ) : null}
      </View>

      <View style={styles.facts}>
        {level(p.tennis_level) ? <Fact label="Tennis" value={level(p.tennis_level)!} /> : null}
        {level(p.padel_level) ? <Fact label="Padel" value={level(p.padel_level)!} /> : null}
        {p.languages.length > 0 ? <Fact label="Plays in" value={p.languages.join(", ")} /> : null}
      </View>

      {p.bio ? <Text style={[text.body, { marginTop: 20 }]}>{p.bio}</Text> : null}

      {memberships.data && memberships.data.length > 0 ? (
        <View style={{ marginTop: 20 }}>
          <Text style={styles.memberOf}>Member of</Text>
          {memberships.data.map((o) => (
            <Link key={o.id} href={{ pathname: "/organisations/[id]", params: { id: o.id } }} asChild>
              <Pressable accessibilityRole="link" style={styles.org}>
                <Avatar person={{ first_name: o.name, last_name: null, tint: o.tint, label: o.acronym }} size={26} />
                <Text style={text.link}>{o.name}</Text>
              </Pressable>
            </Link>
          ))}
        </View>
      ) : null}

      <View style={styles.meaning}>
        <View style={styles.meaningHead}>
          <ShieldIcon size={16} color={colors.courtText} />
          <Text style={styles.meaningTitle}>What this record means</Text>
        </View>
        <Text style={styles.meaningText}>
          The rating is the average of what the people in {isMe ? "your" : "their"} games gave afterwards. Individual
          ratings are never shown to anybody, not even to {isMe ? "you" : "them"}.
        </Text>
        <Text style={styles.meaningText}>
          Games played counts games that were full at the start and that the players said happened. Games hosted counts the
          ones {isMe ? "you" : "they"} hosted.
        </Text>
        <Text style={styles.meaningText}>
          {isMe
            ? "Other members see only those three numbers. The rest of your record, turning up, missed games, leaving late and reports, is for you and the moderator."
            : "The rest of a record, turning up, missed games, leaving late and reports, is seen only by the player and the moderator."}
        </Text>
      </View>

      {isMe ? <Button variant="quiet" label="Edit your profile" onPress={() => router.push("/profile")} /> : null}

      {!isMe ? (
        <Link href={{ pathname: "/report", params: { subjectId: p.id, gameId: gameId ?? "", name: playerName(p) } }} asChild>
          <Pressable accessibilityRole="button" style={{ marginTop: 32 }}>
            <Text style={styles.report}>Report {p.first_name ?? "this player"}</Text>
          </Pressable>
        </Link>
      ) : null}

      {/* Moderators only (00038). The database refuses anybody else. */}
      {me?.is_moderator && !isMe && !p.banned_at ? (
        <SuspendControl memberId={p.id} name={p.first_name ?? "this member"} suspended={!!p.suspended_at} reason={p.suspended_reason} />
      ) : null}

      {/* 00053. Silent: they are never told. */}
      {!isMe ? (
        <Pressable
          accessibilityRole="button"
          style={{ marginTop: 20 }}
          disabled={block.isPending}
          onPress={() => {
            const first = p.first_name ?? "this member";
            Alert.alert(
              `Block ${first}?`,
              `You will stop seeing each other's games, profiles and messages, and neither of you can join a game the other is in. Games you are both already in stay as they are. ${first} is not told. You can unblock them in Settings.`,
              [
                { text: "Cancel", style: "cancel" },
                {
                  text: `Block ${first}`,
                  style: "destructive",
                  onPress: () =>
                    block.mutate(
                      { playerId: p.id, blocked: true },
                      {
                        onSuccess: () => router.back(),
                        onError: (e) =>
                          Alert.alert("Not blocked", e instanceof ApiError ? e.message : "We could not do that just now. Please try again."),
                      },
                    ),
                },
              ],
            );
          }}
        >
          <Text style={styles.report}>{block.isPending ? "Blocking…" : `Block ${p.first_name ?? "this player"}`}</Text>
        </Pressable>
      ) : null}
    </ScrollView>
  );
}

function Tile({ value, label, star }: { value: string; label: string; star?: boolean }) {
  return (
    <View style={styles.tile}>
      <View style={styles.tileRow}>
        {star ? <StarIcon size={18} color="#d18a00" /> : null}
        <Text style={styles.tileValue}>{value}</Text>
      </View>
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
  memberOf: { fontSize: 12, fontWeight: "700", letterSpacing: 0.5, textTransform: "uppercase", color: colors.inkFaint, marginBottom: 8 },
  org: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 5 },
  eyebrow: { textAlign: "center", marginBottom: 12, fontSize: 13, fontWeight: "700", letterSpacing: 0.5, color: colors.inkFaint, textTransform: "uppercase" },
  meaning: { marginTop: 20, backgroundColor: colors.surface, borderRadius: 16, borderWidth: 1, borderColor: colors.line, padding: 16, gap: 8 },
  meaningHead: { flexDirection: "row", alignItems: "center", gap: 8 },
  meaningTitle: { fontSize: 14, fontWeight: "600", color: colors.ink },
  meaningText: { fontSize: 13, lineHeight: 19, color: colors.inkSoft },
  page: { flex: 1, backgroundColor: colors.paper },
  content: { padding: 20, paddingBottom: 48, alignItems: "stretch" },
  name: { marginTop: 12, textAlign: "center", fontFamily: "display", fontSize: 26, fontWeight: "700", color: colors.ink },
  tiles: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 24 },
  tile: { flexGrow: 1, flexBasis: "30%", backgroundColor: colors.surface, borderRadius: 16, borderWidth: 1, borderColor: colors.line, padding: 12 },
  tileRow: { flexDirection: "row", alignItems: "center", gap: 4 },
  tileValue: { fontFamily: "display", fontSize: 20, fontWeight: "800", color: colors.ink },
  tileLabel: { fontSize: 12, color: colors.inkFaint, marginTop: 2 },
  facts: { marginTop: 20, backgroundColor: colors.surface, borderRadius: 16, borderWidth: 1, borderColor: colors.line, paddingHorizontal: 16 },
  fact: { flexDirection: "row", justifyContent: "space-between", gap: 12, paddingVertical: 12, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.line },
  factLabel: { fontSize: 15, color: colors.inkFaint },
  factValue: { flexShrink: 1, textAlign: "right", fontSize: 15, fontWeight: "600", color: colors.ink },
  report: { textAlign: "center", fontSize: 15, color: colors.inkFaint, textDecorationLine: "underline" },
});
