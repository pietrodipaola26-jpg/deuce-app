import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Alert, Pressable, StyleSheet, View } from "react-native";

import { StarIcon } from "@/components/icons";
import { Text } from "@/components/text";
import { Button, Chip, FormError, text } from "@/components/ui";
import { colors } from "@/constants/theme";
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
    return (
      <Panel title="Rate the people you played.">
        <Text style={text.body}>
          Nobody is told who rated them, and only the average is ever shown. It takes ten seconds and it is the whole
          reason the next person can trust this.
        </Text>
        <Text style={[text.small, { marginTop: 8 }]}>
          {others.length === 0
            ? "Nobody else was in this game, so there is nobody to rate."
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
          <Text style={[text.body, { marginTop: 12 }]}>
            You said <Text style={text.strong}>{a.mine ? "it happened" : "it did not happen"}</Text>.
          </Text>
        )}
        {a ? (
          <Text style={[text.small, { marginTop: 8 }]}>
            {a.yes + a.no} of {a.seated} have answered: {a.yes} yes, {a.no} no.
          </Text>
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
    <View style={{ marginTop: 12, gap: 4 }}>
      <FormError message={error} />
      <Button label="Yes, we played" onPress={() => answer(true)} pending={pending} />
      <Button variant="quiet" label="No, it did not happen" onPress={() => answer(false)} disabled={pending} />
    </View>
  );
}

type Ratee = { id: string; first_name: string | null; last_name: string | null };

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
        <Text style={styles.rateName}>{playerName(player)}</Text>
        <View style={styles.given} accessible accessibilityLabel={`You gave ${given} of 5`}>
          {[1, 2, 3, 4, 5].map((n) => (
            <StarIcon key={n} size={18} color={n <= given ? "#d18a00" : colors.rule} />
          ))}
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
      <Text style={styles.rateName}>{playerName(player)}</Text>
      <View style={styles.stars}>
        {[1, 2, 3, 4, 5].map((n) => (
          <Pressable
            key={n}
            accessibilityRole="button"
            accessibilityLabel={`${n} ${n === 1 ? "star" : "stars"}`}
            accessibilityState={{ selected: stars === n }}
            onPress={() => setStars(n)}
            hitSlop={6}
          >
            <StarIcon size={32} color={n <= stars ? "#e0a000" : colors.rule} />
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
      <Button label="Save rating" onPress={save} pending={pending} disabled={stars === 0} />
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
        <Text style={[styles.markText, state === "played" && { color: colors.courtText }]}>Played</Text>
      </Pressable>
      <Pressable accessibilityRole="button" accessibilityState={{ selected: state === "no_show" }} onPress={() => set("no_show")} style={[styles.mark, state === "no_show" && styles.markNoShow]}>
        <Text style={[styles.markText, state === "no_show" && { color: "#9a5b00" }]}>Missed it</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  panel: { marginTop: 24, backgroundColor: colors.surface, borderRadius: 18, borderWidth: 1, borderColor: colors.line, padding: 16, gap: 6 },
  eyebrow: { fontSize: 12, fontWeight: "700", letterSpacing: 0.5, color: colors.courtText, textTransform: "uppercase" },
  title: { fontFamily: "display", fontSize: 20, fontWeight: "700", color: colors.ink, marginBottom: 4 },
  rateRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingVertical: 10 },
  rateBox: { marginTop: 14, paddingTop: 14, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.line, gap: 10 },
  rateName: { fontSize: 16, fontWeight: "600", color: colors.ink },
  given: { flexDirection: "row", gap: 2 },
  stars: { flexDirection: "row", gap: 10 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  attendance: { flexDirection: "row", gap: 6 },
  mark: { borderRadius: 999, borderWidth: 1, borderColor: colors.rule, paddingHorizontal: 10, paddingVertical: 5 },
  markPlayed: { borderColor: colors.courtText, backgroundColor: colors.courtWash },
  markNoShow: { borderColor: "#d18a00", backgroundColor: "#fff4e0" },
  markText: { fontSize: 13, fontWeight: "600", color: colors.inkFaint },
});
