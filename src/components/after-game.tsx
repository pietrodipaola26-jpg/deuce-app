import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Alert, Pressable, StyleSheet, View } from "react-native";

import { Avatar } from "@/components/avatar";
import { Text } from "@/components/text";
import { Button, Chip, FormError, text } from "@/components/ui";
import { colors, lift } from "@/constants/theme";
import { api, ApiError } from "@/lib/api";
import { formatDay, formatTime, playerName } from "@/lib/format";
import { useAnswerSummary, useMyRatings, type Game } from "@/lib/games";
import { answersCloseAt, type GameState } from "@/lib/lifecycle";

/**
 * AFTERWARDS, in the website's order (00031): first "Did this game happen?",
 * and once half the players say yes, ratings for the others. The database
 * decides every step; this only asks and shows its answers.
 */
export function AfterGame({ game, state, userId }: { game: Game; state: GameState; userId: string }) {
  const answers = useAnswerSummary(game.id, state === "answering");
  const ratings = useMyRatings(game.id, userId, state === "played");

  if (state === "played") {
    const others = game.players.filter((p) => p.player_id !== userId);
    const done = others.length > 0 && others.every((p) => ratings.data?.some((r) => r.ratee_id === p.player_id));
    return (
      <Panel title={done ? "You rated everyone. Thank you." : "Rate the people you played."}>
        <Text style={text.body}>
          Nobody is told who rated them, and only the average is ever shown. It takes ten seconds and it is the whole
          reason the next person can trust this.
        </Text>
        <Text style={[text.small, { marginTop: 8 }]}>
          {others.length === 0
            ? "Nobody else was in this game, so there is nobody to rate."
            : done
              ? "Your ratings are saved, and they are final."
              : "Ratings are final. Once you save one it cannot be changed, so take the ten seconds."}
        </Text>
        {others.map((p) => {
          const given = ratings.data?.find((r) => r.ratee_id === p.player_id);
          return <RatePlayer key={p.player_id} gameId={game.id} player={p.profile} given={given?.stars ?? null} />;
        })}
      </Panel>
    );
  }

  if (state === "answering") {
    const a = answers.data;
    const closes = answersCloseAt(game).toISOString();
    const day = formatDay(closes);
    const closesOn = day === "Today" || day === "Tomorrow" ? day.toLowerCase() : `on ${day}`;
    return (
      <Panel title="Did this game happen?">
        <Text style={text.body}>
          Everybody who had a place is asked. Ratings open once half of you say yes. Nobody sees who answered what, only
          how many. Answers close {closesOn} at {formatTime(closes)}.
        </Text>
        {a?.mine == null ? <AnswerButtons gameId={game.id} /> : (
          <View style={styles.said}>
            <Text style={text.body}>
              You said <Text style={text.strong}>{a.mine ? "it happened" : "it did not happen"}</Text>.
            </Text>
          </View>
        )}
        {a ? (
          <View style={styles.tally}>
            <View style={styles.track}>
              <View style={[styles.fill, { flex: a.yes }]} />
              <View style={[styles.fillNo, { flex: a.no }]} />
              <View style={{ flex: Math.max(0, a.seated - a.yes - a.no) }} />
            </View>
            <Text style={text.small}>
              {a.yes + a.no} of {a.seated} have answered: {a.yes} yes, {a.no} no.
            </Text>
          </View>
        ) : null}
      </Panel>
    );
  }

  const ended: Partial<Record<GameState, string>> = {
    unfilled: "This game was not full when it started, so it does not count as played and has no ratings.",
    not_played: "Most of the players said this game did not happen, so it has no ratings.",
    unconfirmed: "Not enough players said this game happened within three days, so it has no ratings.",
  };
  return ended[state] ? (
    <Panel title="Now the game is over">
      <Text style={text.body}>{ended[state]}</Text>
    </Panel>
  ) : null;
}

function Panel({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={styles.panel}>
      <Text style={styles.eyebrow}>Now the game is over</Text>
      <Text style={styles.title}>{title}</Text>
      {children}
    </View>
  );
}

/** Yes or no, asked once more first, because the answer cannot be changed. */
function AnswerButtons({ gameId }: { gameId: string }) {
  const client = useQueryClient();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const answer = (happened: boolean) =>
    Alert.alert(
      happened ? "Yes, we played" : "No, it did not happen",
      `You are saying this game ${happened ? "was played" : "did not happen"}. Your answer cannot be changed afterwards.`,
      [
      { text: "Back", style: "cancel" },
      {
        text: "Confirm",
        onPress: async () => {
          setError(null);
          setPending(true);
          try {
            await api("POST", `/games/${gameId}/answer`, { happened });
            await Promise.all([
              client.invalidateQueries({ queryKey: ["answers", gameId] }),
              client.invalidateQueries({ queryKey: ["game", gameId] }),
            ]);
          } catch (e) {
            setError(e instanceof ApiError ? e.message : "We could not reach Deuce.");
          } finally {
            setPending(false);
          }
        },
      },
    ]);

  return (
    <View style={{ marginTop: 14, gap: 8 }}>
      <FormError message={error} />
      <Button label="Yes, we played" onPress={() => answer(true)} pending={pending} />
      <Button variant="outline" label="No, it did not happen" onPress={() => answer(false)} disabled={pending} />
    </View>
  );
}

type Ratee = { id: string; first_name: string | null; last_name: string | null; tint: number };

/** Stars and a level signal for one player. Final once saved, as on the website. */
function RatePlayer({ gameId, player, given }: { gameId: string; player: Ratee; given: number | null }) {
  const client = useQueryClient();
  const [stars, setStars] = useState(0);
  const [signal, setSignal] = useState<"too_low" | "about_right" | "too_high">("about_right");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  if (given != null) {
    return (
      <View style={styles.rateRow}>
        <Avatar person={player} size={36} />
        <Text style={[styles.rateName, { flex: 1 }]}>{playerName(player)}</Text>
        <View style={styles.given} accessible accessibilityLabel={`You gave ${given} of 5`}>
          <Text style={styles.givenValue}>{given}</Text>
          <Text style={styles.givenOf}>/ 5</Text>
        </View>
      </View>
    );
  }

  async function save() {
    setError(null);
    setPending(true);
    try {
      await api("POST", `/games/${gameId}/ratings`, { rateeId: player.id, stars, signal });
      await client.invalidateQueries({ queryKey: ["my-ratings", gameId] });
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "We could not reach Deuce.");
      setPending(false);
    }
  }

  return (
    <View style={styles.rateBox}>
      <View style={styles.who}>
        <Avatar person={player} size={42} />
        <Text style={styles.rateName}>{playerName(player)}</Text>
      </View>
      {/* One to five, the chosen one lit. Each is still read out as stars. */}
      <View style={styles.scale}>
        {[1, 2, 3, 4, 5].map((n) => (
          <Pressable
            key={n}
            accessibilityRole="button"
            accessibilityLabel={`${n} ${n === 1 ? "star" : "stars"}`}
            accessibilityState={{ selected: stars === n }}
            onPress={() => setStars(n)}
            style={{ flex: 1 }}
          >
            <View style={[styles.step, stars === n && styles.stepOn]}>
              <Text style={[styles.stepText, stars === n && { color: colors.ink }]}>{n}</Text>
            </View>
          </Pressable>
        ))}
      </View>
      <Text style={text.small}>Was the level right?</Text>
      <View style={styles.chips}>
        <Chip label="Below their level" selected={signal === "too_low"} onPress={() => setSignal("too_low")} />
        <Chip label="Level was right" selected={signal === "about_right"} onPress={() => setSignal("about_right")} />
        <Chip label="Above their level" selected={signal === "too_high"} onPress={() => setSignal("too_high")} />
      </View>
      <FormError message={error} />
      <Button variant="ink" label="Save rating" onPress={save} pending={pending} disabled={stars === 0} />
    </View>
  );
}

/**
 * Who turned up, next to each name (00020): anybody who played can say, the
 * host included, and a no-show only counts when two people agree. Tapping the
 * chosen answer again clears it.
 */
export function AttendanceButtons({
  gameId,
  playerId,
  mine,
}: {
  gameId: string;
  playerId: string;
  mine: "played" | "no_show" | null;
}) {
  const client = useQueryClient();
  const [state, setState] = useState(mine);

  const set = async (next: "played" | "no_show") => {
    const target = state === next ? null : next;
    const before = state;
    setState(target);
    try {
      await api("POST", `/games/${gameId}/attendance`, { playerId, state: target ?? "unknown" });
      await client.invalidateQueries({ queryKey: ["marks", gameId] });
    } catch (e) {
      setState(before);
      Alert.alert("Not saved", e instanceof ApiError ? e.message : "We could not reach Deuce.");
    }
  };

  return (
    <View style={styles.attendance}>
      <Pressable accessibilityRole="button" accessibilityState={{ selected: state === "played" }} onPress={() => set("played")} style={[styles.mark, state === "played" && styles.markPlayed]}>
        <Text style={[styles.markText, state === "played" && { color: colors.ink }]}>Played</Text>
      </Pressable>
      <Pressable accessibilityRole="button" accessibilityState={{ selected: state === "no_show" }} onPress={() => set("no_show")} style={[styles.mark, state === "no_show" && styles.markNoShow]}>
        <Text style={[styles.markText, state === "no_show" && { color: colors.warn }]}>Missed it</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  panel: { marginTop: 24, backgroundColor: colors.surface, borderRadius: 24, padding: 18, gap: 6, ...lift },
  eyebrow: { ...text.eyebrow, color: colors.courtText },
  title: { fontFamily: "display", fontSize: 24, lineHeight: 27, fontWeight: "800", letterSpacing: -0.9, color: colors.ink, marginTop: 2, marginBottom: 4 },
  said: { marginTop: 12, backgroundColor: colors.courtWash, borderRadius: 16, paddingHorizontal: 14, paddingVertical: 12 },
  tally: { marginTop: 12, gap: 8 },
  track: { flexDirection: "row", height: 8, borderRadius: 4, overflow: "hidden", backgroundColor: colors.chip },
  fill: { backgroundColor: colors.court },
  fillNo: { backgroundColor: colors.edge },
  rateRow: { flexDirection: "row", alignItems: "center", gap: 12, marginTop: 12, paddingTop: 12, borderTopWidth: 1, borderTopColor: colors.line },
  rateBox: { marginTop: 14, padding: 16, borderRadius: 20, backgroundColor: colors.paper, gap: 12 },
  who: { flexDirection: "row", alignItems: "center", gap: 12 },
  rateName: { fontSize: 16, fontWeight: "700", color: colors.ink },
  given: { flexDirection: "row", alignItems: "baseline", gap: 3, backgroundColor: colors.court, borderRadius: 12, paddingHorizontal: 10, paddingVertical: 4 },
  givenValue: { fontFamily: "display", fontSize: 18, fontWeight: "800", color: colors.ink },
  givenOf: { fontSize: 12, fontWeight: "700", color: colors.courtText },
  scale: { flexDirection: "row", gap: 6 },
  step: { height: 46, borderRadius: 14, backgroundColor: colors.surface, alignItems: "center", justifyContent: "center" },
  stepOn: { backgroundColor: colors.court },
  stepText: { fontFamily: "display", fontSize: 18, fontWeight: "800", color: colors.inkFaint },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  attendance: { flexDirection: "row", gap: 6 },
  mark: { borderRadius: 999, borderWidth: 1.5, borderColor: colors.rule, paddingHorizontal: 11, paddingVertical: 5 },
  markPlayed: { borderColor: colors.court, backgroundColor: colors.court },
  markNoShow: { borderColor: colors.warnWash, backgroundColor: colors.warnWash },
  markText: { fontSize: 13, fontWeight: "700", color: colors.inkFaint },
});
