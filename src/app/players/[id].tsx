import { Link, router, Stack, useLocalSearchParams } from "expo-router";
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, View } from "react-native";

import { Avatar } from "@/components/avatar";
import { ShieldIcon, StarIcon } from "@/components/icons";
import { SuspendControl } from "@/components/moderator-controls";
import { Mono } from "@/components/org-pieces";
import { StatusChip } from "@/components/status-chip";
import { Text } from "@/components/text";
import { Button, text } from "@/components/ui";
import { LEVELS } from "@/constants/levels";
import { colors, lift } from "@/constants/theme";
import { ApiError } from "@/lib/api";
import { useSetBlock } from "@/lib/blocks";
import { playerName } from "@/lib/format";
import { usePlayerOrganisations } from "@/lib/organisations";
import { usePlayer } from "@/lib/players";
import { useSession } from "@/lib/session";

/**
 * A PLAYER'S RECORD, the thing that makes playing with a stranger reasonable.
 *
 * The profile and player_stats are read through Supabase, and the database
 * decides which numbers another member may see (00037): the rating, games
 * played and games hosted to everybody, the rest only to the player themself.
 * Somebody with no history shows as new, not as perfect.
 */
export default function Player() {
  const { id, gameId } = useLocalSearchParams<{ id: string; gameId?: string }>();
  const { profile: me } = useSession();
  const isMe = me?.id === id;
  const block = useSetBlock();
  const memberships = usePlayerOrganisations(id);
  const player = usePlayer(id);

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

  const level = (v: number | null) => (v == null ? null : `${LEVELS.find((l) => l.value === v)?.name ?? ""} ${v}`);
  const rated = (s?.rating_count ?? 0) > 0;
  const restricted = s != null && s.no_shows === null;
  const first = p.first_name ?? "this player";
  const about = [[p.programme, p.study_year].filter(Boolean).join(", "), p.languages.length ? p.languages.join(", ") : null]
    .filter(Boolean)
    .join(" · ");

  function confirmBlock() {
    const name = p!.first_name ?? "this member";
    Alert.alert(
      `Block ${name}?`,
      `You will stop seeing each other's games, profiles and messages, and neither of you can join a game the other is in. Games you are both already in stay as they are. ${name} is not told. You can unblock them in Settings.`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: `Block ${name}`,
          style: "destructive",
          onPress: () =>
            block.mutate(
              { playerId: p!.id, blocked: true },
              {
                onSuccess: () => router.back(),
                onError: (e) =>
                  Alert.alert("Not blocked", e instanceof ApiError ? e.message : "We could not do that just now. Please try again."),
              },
            ),
        },
      ],
    );
  }

  return (
    <ScrollView style={styles.page} contentContainerStyle={styles.content}>
      <Stack.Screen options={{ title: "" }} />
      <View style={styles.head}>
        <View style={styles.ring}>
          <Avatar person={p} size={88} />
        </View>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={styles.eyebrow}>{isMe ? "This is you" : "Player"}</Text>
          <Text style={styles.name} accessibilityRole="header">
            {playerName(p)}
          </Text>
          {about ? <Text style={[text.small, { marginTop: 4 }]}>{about}</Text> : null}
          <View style={styles.tags}>
            {level(p.tennis_level) ? <StatusChip label={`Tennis · ${level(p.tennis_level)}`} tone="ink" /> : null}
            {level(p.padel_level) ? <StatusChip label={`Padel · ${level(p.padel_level)}`} /> : null}
          </View>
        </View>
      </View>

      <View style={styles.tiles}>
        <Tile value={String(s?.games_played ?? 0)} label="games played" />
        <Tile
          value={rated ? Number(s?.rating).toFixed(1) : "New"}
          star={rated}
          label={rated ? `rating · ${s?.rating_count} rated` : "not rated yet"}
          lit
        />
        <Tile value={String(s?.games_hosted ?? 0)} label={s?.games_hosted === 1 ? "game hosted" : "games hosted"} />
      </View>
      {!restricted ? (
        <View style={[styles.tiles, { marginTop: 10 }]}>
          <Tile value={s?.reliability == null ? "New" : `${s.reliability}%`} label={s?.reliability == null ? "no games yet" : "turned up"} small />
          <Tile value={String(s?.no_shows ?? 0)} label={s?.no_shows === 1 ? "missed game" : "missed games"} small />
          <Tile value={String(s?.late_withdrawals ?? 0)} label="left late" small />
          <Tile value={String(s?.reports ?? 0)} label={s?.reports === 1 ? "report" : "reports"} small />
        </View>
      ) : null}

      {p.bio ? <Text style={[styles.bio]}>{p.bio}</Text> : null}

      {memberships.data && memberships.data.length > 0 ? (
        <View style={{ marginTop: 22 }}>
          <Text style={[text.eyebrow, { marginBottom: 10 }]}>Member of</Text>
          <View style={styles.list}>
            {memberships.data.map((o, i) => (
              <Link key={o.id} href={{ pathname: "/organisations/[id]", params: { id: o.id } }} asChild>
                <Pressable accessibilityRole="link">
                  <View style={[styles.org, i > 0 && styles.rule]}>
                    <Mono name={o.name} acronym={o.acronym} tint={o.tint} size={34} />
                    <Text style={styles.orgName}>{o.name}</Text>
                  </View>
                </Pressable>
              </Link>
            ))}
          </View>
        </View>
      ) : null}

      <View style={styles.meaning}>
        <View style={styles.meaningHead}>
          <ShieldIcon size={16} color={colors.court} />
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

      {isMe ? (
        <View style={{ marginTop: 20 }}>
          <Button variant="outline" label="Edit your profile" onPress={() => router.push("/profile")} />
        </View>
      ) : (
        <View style={styles.actions}>
          <View style={{ flex: 1 }}>
            <Button
              variant="outline"
              label={`Report ${first}`}
              onPress={() =>
                router.push({ pathname: "/report", params: { subjectId: p.id, gameId: gameId ?? "", name: playerName(p) } })
              }
            />
          </View>
          <View style={{ flex: 1 }}>
            <Button
              variant="danger"
              label={block.isPending ? "Blocking…" : `Block ${first}`}
              disabled={block.isPending}
              onPress={confirmBlock}
            />
          </View>
        </View>
      )}

      {/* Moderators only (00038). The database refuses anybody else. */}
      {me?.is_moderator && !isMe && !p.banned_at ? (
        <SuspendControl memberId={p.id} name={p.first_name ?? "this member"} suspended={!!p.suspended_at} reason={p.suspended_reason} />
      ) : null}
    </ScrollView>
  );
}

function Tile({ value, label, star, lit, small }: { value: string; label: string; star?: boolean; lit?: boolean; small?: boolean }) {
  return (
    <View style={[styles.tile, lit && { backgroundColor: colors.court }, small && { paddingVertical: 10 }]}>
      <View style={styles.tileRow}>
        {star ? <StarIcon size={18} color={colors.ink} /> : null}
        {/* One line: "100%" broke into "100" and "%" in a small tile. */}
        <Text style={[styles.tileValue, small && { fontSize: 20 }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6}>
          {value}
        </Text>
      </View>
      <Text style={[styles.tileLabel, lit && { color: colors.courtText }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.paper },
  content: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 48 },
  head: { flexDirection: "row", alignItems: "center", gap: 16 },
  ring: { marginLeft: 6, borderRadius: 50, borderWidth: 2, borderColor: colors.court, padding: 4 },
  eyebrow: { ...text.eyebrow },
  name: { marginTop: 4, fontFamily: "display", fontSize: 28, lineHeight: 30, fontWeight: "800", letterSpacing: -1.2, color: colors.ink },
  tags: { flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 10 },
  tiles: { flexDirection: "row", gap: 10, marginTop: 22 },
  tile: { flex: 1, backgroundColor: colors.surface, borderRadius: 20, paddingHorizontal: 14, paddingVertical: 14, ...lift },
  tileRow: { flexDirection: "row", alignItems: "center", gap: 4 },
  tileValue: { fontFamily: "display", fontSize: 28, fontWeight: "800", letterSpacing: -1.1, color: colors.ink },
  tileLabel: { marginTop: 2, fontSize: 12, fontWeight: "600", color: colors.inkFaint },
  bio: { marginTop: 20, fontSize: 16, lineHeight: 24, fontWeight: "500", color: colors.ink },
  list: { backgroundColor: colors.surface, borderRadius: 20, overflow: "hidden", ...lift },
  org: { flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 14, paddingVertical: 10 },
  rule: { borderTopWidth: 1, borderTopColor: colors.line },
  orgName: { flex: 1, fontSize: 15, fontWeight: "700", color: colors.ink },
  meaning: { marginTop: 22, backgroundColor: colors.band, borderRadius: 24, padding: 18, gap: 8 },
  meaningHead: { flexDirection: "row", alignItems: "center", gap: 8 },
  meaningTitle: { fontSize: 15, fontWeight: "700", color: colors.onBand },
  meaningText: { fontSize: 14, lineHeight: 20, fontWeight: "500", color: colors.onBandSoft },
  actions: { flexDirection: "row", gap: 10, marginTop: 24 },
});
