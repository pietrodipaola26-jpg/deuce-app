import { useQuery } from "@tanstack/react-query";
import { router, Stack, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, Alert, View } from "react-native";

import { Avatar } from "@/components/avatar";
import { draftToBody, EventGameFields, gameToDraft, type EventGameDraft } from "@/components/event-game-fields";
import { pieces } from "@/components/org-pieces";
import { askReason, Small } from "@/components/organiser-pieces";
import { Screen } from "@/components/screen";
import { StatusChip } from "@/components/status-chip";
import { Text } from "@/components/text";
import { Button, FormError } from "@/components/ui";
import { colors } from "@/constants/theme";
import { ApiError } from "@/lib/api";
import { formatAgo, formatFullDate, formatPrice, formatTime, playerName } from "@/lib/format";
import { useGame, type Game } from "@/lib/games";
import { gameState } from "@/lib/lifecycle";
import { useOrganiserAction } from "@/lib/organiser";
import { supabase } from "@/lib/supabase";
import { useVenues } from "@/lib/venues";

/**
 * ONE GAME OF AN ORGANISER'S EVENT, the website's /organiser/games/[id]
 * (00047): change it, cancel it, take a player out, report one, and read its
 * thread. Reading only: an organiser does not write in a game's thread, and
 * the players are told it can read it.
 */
export default function OrganiserGame() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const game = useGame(id);
  if (game.isPending) return <ActivityIndicator style={{ marginTop: 60 }} color={colors.inkFaint} />;
  if (!game.data) return <Text style={[pieces.empty, { padding: 24 }]}>This game is not on Deuce any more.</Text>;
  return <GameView game={game.data} />;
}

function GameView({ game: g }: { game: Game }) {
  const venues = useVenues();
  const action = useOrganiserAction();
  const [draft, setDraft] = useState<EventGameDraft>(() => gameToDraft(g));
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const s = gameState(g);
  const open = s === "open" || s === "full";
  const fail = (e: unknown) => Alert.alert("Not done", e instanceof ApiError ? e.message : "We could not do that just now.");

  const thread = useQuery({
    queryKey: ["thread", g.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("messages")
        .select("id, body, is_system, created_at, removed_at, sender:profiles ( first_name, last_name )")
        .eq("game_id", g.id)
        .order("created_at", { ascending: true })
        .limit(300);
      if (error) throw new Error("We could not load the thread.");
      return data ?? [];
    },
  });

  function save() {
    setError(null);
    setSaved(false);
    action.mutate(
      { method: "PATCH", path: `/organiser/games/${g.id}`, body: draftToBody(draft) },
      { onSuccess: () => setSaved(true), onError: (e) => setError(e instanceof ApiError ? e.message : "We could not save that game.") },
    );
  }

  return (
    <Screen>
      <Stack.Screen options={{ title: "" }} />
      <View style={pieces.chips}>
        <StatusChip label={g.sport === "tennis" ? "Tennis" : "Padel"} />
        {s === "cancelled" ? <StatusChip label="Cancelled" tone="danger" /> : null}
        {s === "played" ? <StatusChip label="Played" /> : null}
        {s === "playing" ? <StatusChip label="Playing now" tone="live" /> : null}
      </View>
      <Text style={[pieces.title, { fontSize: 24 }]} accessibilityRole="header">
        {formatTime(g.starts_at)} at {g.venue.name}
      </Text>
      <Text style={pieces.lead}>
        {formatFullDate(g.starts_at)} · {g.minutes} min · {formatPrice(g.price_cents)}
      </Text>

      <Text style={[pieces.eyebrow, { marginTop: 24 }]}>
        Players ({g.taken} of {g.spots})
      </Text>
      {g.players.length === 0 ? (
        <Text style={[pieces.soft, { marginTop: 8 }]}>Nobody has joined yet.</Text>
      ) : (
        <View style={pieces.panel}>
          {g.players.map((p, i) => (
            <View key={p.player_id} style={[pieces.orgRow, i > 0 && pieces.rule]}>
              <Avatar person={p.profile} size={32} />
              <Text style={[pieces.orgName, { flex: 1 }]}>{playerName(p.profile)}</Text>
              {open ? (
                <Small
                  label="Remove"
                  onPress={() =>
                    askReason(
                      (reason) => action.mutate({ method: "DELETE", path: `/organiser/games/${g.id}/players/${p.player_id}`, body: { reason } }, { onError: fail }),
                      `Take ${p.profile.first_name ?? "this player"} out?`,
                      "They are told, with your reason, and cannot join this game again.",
                    )
                  }
                />
              ) : null}
              {/* Organisers report players in their events (00049). */}
              <Small
                label="Report"
                onPress={() => router.push({ pathname: "/report", params: { subjectId: p.player_id, gameId: g.id, name: playerName(p.profile) } })}
              />
            </View>
          ))}
        </View>
      )}
      {g.waiting > 0 ? <Text style={[pieces.small, { marginTop: 6 }]}>{g.waiting} waiting for a place.</Text> : null}

      {open ? (
        <>
          <Text style={[pieces.eyebrow, { marginTop: 28, marginBottom: 12 }]}>Change the game</Text>
          <EventGameFields value={draft} onChange={setDraft} venues={venues.data ?? []} locked={g.players.length > 0} />
          <FormError message={error} />
          {saved ? <Text style={[pieces.soft, { marginBottom: 8 }]}>Saved. The players are told what changed.</Text> : null}
          <Button label="Save the changes" onPress={save} pending={action.isPending} />
          <Button
            variant="quiet"
            label="Cancel this game"
            onPress={() =>
              askReason(
                (reason) => action.mutate({ method: "DELETE", path: `/organiser/games/${g.id}`, body: { reason } }, { onError: fail }),
                "Cancel this game?",
                "Everybody in it is told, with your reason.",
              )
            }
          />
        </>
      ) : null}

      <Text style={[pieces.eyebrow, { marginTop: 28 }]}>The game thread</Text>
      <Text style={[pieces.small, { marginTop: 4 }]}>You can read this thread, and the players are told so. You cannot write in it.</Text>
      <View style={[pieces.card, { gap: 10 }]}>
        {(thread.data ?? []).length === 0 ? (
          <Text style={pieces.small}>Nothing here yet.</Text>
        ) : (
          (thread.data ?? []).map((m) =>
            m.is_system ? (
              <Text key={m.id} style={pieces.small}>
                {m.body}
              </Text>
            ) : (
              <View key={m.id}>
                <Text style={pieces.small}>
                  {m.sender ? playerName(m.sender) : "A player"} · {formatAgo(m.created_at)}
                </Text>
                <Text style={[pieces.soft, { color: colors.ink }]}>{m.removed_at ? "Removed by a moderator." : m.body}</Text>
              </View>
            ),
          )
        )}
      </View>
    </Screen>
  );
}
