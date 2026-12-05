import { router, Stack, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import {
  blankGame,
  draftProblem,
  draftSummary,
  draftToBody,
  EventGameFields,
  Section,
  styles as fieldStyles,
  type EventGameDraft,
} from "@/components/event-game-fields";
import { Screen } from "@/components/screen";
import { Text } from "@/components/text";
import { Button, Chip, Field, FormError, text } from "@/components/ui";
import { colors, lift } from "@/constants/theme";
import { ApiError } from "@/lib/api";
import { useOrganiserAction } from "@/lib/organiser";
import { useVenues } from "@/lib/venues";

const MAX_GAMES = 15;

/**
 * CREATE AN EVENT, or ADD GAMES to one (?add=<event id>&count=<games already
 * there>), the website's /organiser/events/new and /add. An event is posted in
 * one go with its games; each game is edited one at a time and shown as a
 * summary otherwise. create_event() and add_event_games() (00047) hold the
 * limits; a refused game comes back as "Game 2: …".
 */
export default function NewEvent() {
  const { add, count } = useLocalSearchParams<{ add?: string; count?: string }>();
  const already = Number(count ?? 0) || 0;
  const venues = useVenues();
  const action = useOrganiserAction();

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [rules, setRules] = useState("");
  const [visibility, setVisibility] = useState<"open" | "members" | null>(null);
  const [games, setGames] = useState<EventGameDraft[]>([blankGame()]);
  const [editing, setEditing] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const room = MAX_GAMES - already - games.length;

  function addGame() {
    const last = games[games.length - 1]!;
    // The next game starts from the last one, a day later: events repeat.
    const next = { ...last, start: new Date(last.start.getTime() + 24 * 3600_000) };
    setGames([...games, next]);
    setEditing(games.length);
  }

  /** An exact copy of game i, as the website's "Duplicate game": change what differs. */
  function duplicateGame(i: number) {
    if (room <= 0) return;
    setGames([...games, { ...games[i]!, provides: [...games[i]!.provides] }]);
    setEditing(games.length);
  }

  function removeGame(i: number) {
    setGames(games.filter((_, j) => j !== i));
    setEditing(Math.max(0, i - 1));
  }

  async function post() {
    setError(null);
    if (!add) {
      if (!description.trim()) return setError("Describe the event.");
      if (!visibility) return setError("Choose whether the event is open to all players or for members only.");
    }
    for (const [i, g] of games.entries()) {
      const problem = draftProblem(g);
      if (problem) {
        setEditing(i);
        return setError(`Game ${already + i + 1}: ${problem}`);
      }
    }
    try {
      if (add) {
        await action.mutateAsync({ method: "POST", path: `/organiser/events/${add}/games`, body: { games: games.map(draftToBody), alreadyThere: already } });
        router.back();
      } else {
        const r = await action.mutateAsync({
          method: "POST",
          path: "/organiser/events",
          body: { title, description, rules, visibility, games: games.map(draftToBody) },
        });
        router.replace({ pathname: "/organiser/events/[id]", params: { id: r.id! } });
      }
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "We could not reach Deuce. Check your connection.");
    }
  }

  return (
    <Screen
      footer={
        <>
          <FormError message={error} />
          <Button
            label={add ? `Add ${games.length === 1 ? "this game" : `these ${games.length} games`}` : "Post the event"}
            onPress={post}
            pending={action.isPending}
          />
        </>
      }
    >
      <Stack.Screen options={{ title: add ? "Add games" : "Create event" }} />
      {!add ? (
        <>
          <Field label="Title" optional hint="Shown under your organisation's name." value={title} onChangeText={setTitle} maxLength={60} placeholder="Winter ladder" />
          <Field
            label="Description"
            value={description}
            onChangeText={setDescription}
            multiline
            maxLength={1000}
            style={{ minHeight: 88, paddingTop: 14, textAlignVertical: "top" }}
            placeholder="What it is, who it is for."
          />
          <Field
            label="Rules"
            optional
            value={rules}
            onChangeText={setRules}
            multiline
            maxLength={2000}
            style={{ minHeight: 70, paddingTop: 14, textAlignVertical: "top" }}
          />
          <Section title="Who can join?" hint="Every player sees the event. For members only, only your members see and join its games.">
            <View style={fieldStyles.chips}>
              <Chip label="Open to all players" selected={visibility === "open"} onPress={() => setVisibility("open")} />
              <Chip label="Members only" selected={visibility === "members"} onPress={() => setVisibility("members")} />
            </View>
          </Section>
        </>
      ) : null}

      <Text style={fieldStyles.sectionTitle}>
        Games ({already + games.length} of {MAX_GAMES})
      </Text>
      {games.map((g, i) =>
        i === editing ? (
          <View key={i} style={s.open}>
            <View style={s.head}>
              <Text style={s.number}>Game {already + i + 1}</Text>
              <View style={{ flexDirection: "row", gap: 16 }}>
                {room > 0 ? (
                  <Text accessibilityRole="button" style={text.link} onPress={() => duplicateGame(i)}>
                    Duplicate
                  </Text>
                ) : null}
                {games.length > 1 ? (
                  <Text accessibilityRole="button" style={text.link} onPress={() => removeGame(i)}>
                    Remove
                  </Text>
                ) : null}
              </View>
            </View>
            <EventGameFields value={g} venues={venues.data ?? []} onChange={(next) => setGames(games.map((x, j) => (j === i ? next : x)))} />
          </View>
        ) : (
          <Pressable key={i} accessibilityRole="button" onPress={() => setEditing(i)} style={s.closed}>
            <Text style={s.number}>Game {already + i + 1}</Text>
            <Text style={text.small}>{draftSummary(g, venues.data ?? [])}</Text>
          </Pressable>
        ),
      )}
      {room > 0 ? <Button variant="quiet" label="Add another game" onPress={addGame} /> : <Text style={text.small}>An event has at most 15 games.</Text>}
    </Screen>
  );
}

const s = StyleSheet.create({
  open: { borderRadius: 22, padding: 16, marginBottom: 12, backgroundColor: colors.surface, ...lift },
  closed: { borderRadius: 22, padding: 16, marginBottom: 10, backgroundColor: colors.surface, gap: 2, ...lift },
  head: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 12 },
  number: { fontFamily: "display", fontSize: 17, fontWeight: "800", letterSpacing: -0.4, color: colors.ink },
});
