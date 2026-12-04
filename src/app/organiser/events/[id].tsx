import { router, Stack, useLocalSearchParams } from "expo-router";
import { useCallback, useState } from "react";
import { ActivityIndicator, Alert, RefreshControl, ScrollView, StyleSheet, View } from "react-native";

import { Avatar } from "@/components/avatar";
import { pieces } from "@/components/org-pieces";
import { askReason, Small } from "@/components/organiser-pieces";
import { StatusChip } from "@/components/status-chip";
import { Text } from "@/components/text";
import { Button, Field, FormError } from "@/components/ui";
import { colors } from "@/constants/theme";
import { ApiError } from "@/lib/api";
import { sportsLabel, useEvent } from "@/lib/events";
import { formatFullDate, formatTime, playerName } from "@/lib/format";
import { useEventGames } from "@/lib/games";
import { gameState } from "@/lib/lifecycle";
import { useOrganiserAction } from "@/lib/organiser";
import { useScreenRefresh } from "@/lib/refresh";

/**
 * THE ORGANISER'S EVENT, the website's /organiser/events/[id] (00047): its
 * details, every game with who is in it, and what the organiser can do: edit
 * the details, add games (up to 15), manage a game, remove a player from a game
 * or from the whole event, cancel.
 */
export default function OrganiserEvent() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const event = useEvent(id);
  const games = useEventGames(id);
  const action = useOrganiserAction();
  const [editing, setEditing] = useState(false);
  const { refetch: re1 } = event;
  const { refetch: re2 } = games;
  const pull = useScreenRefresh(useCallback(() => Promise.all([re1(), re2()]), [re1, re2]));

  if (event.isPending) return <ActivityIndicator style={{ marginTop: 60 }} color={colors.inkFaint} />;
  const e = event.data;
  if (!e) return <Text style={[pieces.empty, { padding: 24 }]}>This event is not on Deuce any more.</Text>;
  const active = e.state === "active";
  const list = games.data ?? [];
  const fail = (err: unknown) => Alert.alert("Not done", err instanceof ApiError ? err.message : "We could not do that just now.");

  function removePlayer(gameId: string, playerId: string, name: string) {
    Alert.alert(`Take ${name} out?`, "They are told. Out of this game, they cannot join it again. Out of the event, they leave all its games and cannot join any added later.", [
      { text: "Cancel", style: "cancel" },
      { text: "Out of this game", onPress: () => askReason((reason) => action.mutate({ method: "DELETE", path: `/organiser/games/${gameId}/players/${playerId}`, body: { reason } }, { onError: fail })) },
      { text: "Out of the event", style: "destructive", onPress: () => askReason((reason) => action.mutate({ method: "DELETE", path: `/organiser/events/${id}/players/${playerId}`, body: { reason } }, { onError: fail })) },
    ]);
  }

  function cancelEvent() {
    askReason(
      (reason) => action.mutate({ method: "DELETE", path: `/organiser/events/${id}`, body: { reason } }, { onError: fail }),
      "Cancel the event?",
      "Every game still to come is cancelled, and everybody in them is told, with your reason.",
    );
  }

  return (
    <ScrollView style={pieces.page} contentContainerStyle={pieces.content} refreshControl={<RefreshControl {...pull} tintColor={colors.inkFaint} />}>
      <Stack.Screen options={{ title: "" }} />
      <View style={pieces.chips}>
        <StatusChip label={e.visibility === "members" ? "Members only" : "Open to all players"} tone={e.visibility === "members" ? "accent" : "plain"} />
        <StatusChip label={sportsLabel(e.sports)} />
        {e.state === "cancelled" ? <StatusChip label="Cancelled" tone="danger" /> : null}
        {e.state === "past" ? <StatusChip label="Past" /> : null}
      </View>
      {editing ? (
        <DetailsEditor
          eventId={id}
          initial={{ title: e.title ?? "", description: e.description, rules: e.rules ?? "" }}
          onDone={() => setEditing(false)}
        />
      ) : (
        <>
          <Text style={[pieces.title, { fontSize: 26 }]} accessibilityRole="header">
            {e.title ?? e.organiserName}
          </Text>
          <Text style={pieces.lead}>{e.description}</Text>
          {e.rules ? (
            <>
              <Text style={[pieces.eyebrow, { marginTop: 18 }]}>Rules</Text>
              <Text style={[pieces.soft, { marginTop: 6 }]}>{e.rules}</Text>
            </>
          ) : null}
          {active ? (
            <>
              <Text style={[pieces.small, { marginTop: 14 }]}>
                {e.spotsLeft} of {e.spotsTotal} places still free
              </Text>
              <Button variant="quiet" label="Edit the details" onPress={() => setEditing(true)} />
            </>
          ) : null}
        </>
      )}

      <View style={styles.gamesHead}>
        <Text style={pieces.eyebrow}>Games ({list.length} of 15)</Text>
        {active && list.length < 15 ? (
          <Small label="Add games" onPress={() => router.push({ pathname: "/organiser/events/new", params: { add: id, count: String(list.length) } })} />
        ) : null}
      </View>

      {list.map((g) => {
        const s = gameState(g);
        const open = s === "open" || s === "full";
        return (
          <View key={g.id} style={pieces.card}>
            <View style={styles.gameHead}>
              <View style={{ flex: 1 }}>
                <Text style={pieces.orgName}>
                  {g.sport === "tennis" ? "Tennis" : "Padel"} · {formatTime(g.starts_at)} at {g.venue.name}
                </Text>
                <Text style={pieces.small}>
                  {formatFullDate(g.starts_at)} · {g.minutes} min · {g.taken} of {g.spots} places
                  {g.waiting > 0 ? ` · ${g.waiting} waiting` : ""}
                </Text>
              </View>
              <Small label={open ? "Manage" : "Open"} onPress={() => router.push({ pathname: "/organiser/games/[id]", params: { id: g.id } })} />
            </View>
            <View style={pieces.chips}>
              {s === "cancelled" ? <StatusChip label="Cancelled" tone="danger" /> : null}
              {s === "playing" ? <StatusChip label="Playing now" tone="live" /> : null}
              {s === "played" ? <StatusChip label="Played" /> : null}
            </View>
            {g.players.length === 0 ? (
              <Text style={pieces.small}>Nobody has joined yet.</Text>
            ) : (
              g.players.map((p) => (
                <View key={p.player_id} style={styles.player}>
                  <Avatar person={p.profile} size={28} />
                  <Text style={[pieces.soft, { flex: 1, color: colors.ink }]}>{playerName(p.profile)}</Text>
                  {open ? <Small label="Remove" onPress={() => removePlayer(g.id, p.player_id, p.profile.first_name ?? "this player")} /> : null}
                </View>
              ))
            )}
          </View>
        );
      })}

      {active ? (
        <View style={{ marginTop: 28 }}>
          <Button variant="quiet" label="Cancel the event" onPress={cancelEvent} />
        </View>
      ) : null}
    </ScrollView>
  );
}

function DetailsEditor({ eventId, initial, onDone }: { eventId: string; initial: { title: string; description: string; rules: string }; onDone: () => void }) {
  const action = useOrganiserAction();
  const [title, setTitle] = useState(initial.title);
  const [description, setDescription] = useState(initial.description);
  const [rules, setRules] = useState(initial.rules);
  const [error, setError] = useState<string | null>(null);
  return (
    <View style={{ marginTop: 16 }}>
      <Field label="Title" optional value={title} onChangeText={setTitle} maxLength={60} />
      <Field label="Description" value={description} onChangeText={setDescription} multiline maxLength={1000} style={{ minHeight: 88, paddingTop: 14, textAlignVertical: "top" }} />
      <Field label="Rules" optional value={rules} onChangeText={setRules} multiline maxLength={2000} style={{ minHeight: 70, paddingTop: 14, textAlignVertical: "top" }} />
      <FormError message={error} />
      <Button
        label="Save"
        pending={action.isPending}
        onPress={() =>
          action.mutate(
            { method: "PATCH", path: `/organiser/events/${eventId}`, body: { title, description, rules } },
            { onSuccess: onDone, onError: (e) => setError(e instanceof ApiError ? e.message : "We could not save that.") },
          )
        }
      />
      <Button variant="quiet" label="Cancel" onPress={onDone} />
    </View>
  );
}

const styles = StyleSheet.create({
  gamesHead: { marginTop: 32, flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  gameHead: { flexDirection: "row", gap: 10, alignItems: "flex-start" },
  player: { flexDirection: "row", alignItems: "center", gap: 10, paddingTop: 8, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.line },
});
