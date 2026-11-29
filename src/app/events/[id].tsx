import { Link, router, Stack, useLocalSearchParams } from "expo-router";
import { useCallback } from "react";
import { ActivityIndicator, Alert, Pressable, RefreshControl, ScrollView, StyleSheet, View } from "react-native";

import { Avatar } from "@/components/avatar";
import { pieces } from "@/components/org-pieces";
import { StatusChip } from "@/components/status-chip";
import { Text } from "@/components/text";
import { Button } from "@/components/ui";
import { colors } from "@/constants/theme";
import { ApiError } from "@/lib/api";
import { sportsLabel, useEvent } from "@/lib/events";
import { formatFullDate, formatPrice, formatTime } from "@/lib/format";
import { useEventGames, useSeatAction, type Game } from "@/lib/games";
import { gameState } from "@/lib/lifecycle";
import { useScreenRefresh } from "@/lib/refresh";
import { useSession } from "@/lib/session";

/**
 * AN EVENT'S PAGE, the website's (00047): the card, the rules, and the games
 * with Join. A player sees and joins the games only when the event is open to
 * all players or they are a member of the organiser; otherwise the page says
 * how to become one. The games come through the games policy, so the list is
 * empty for anybody the database would not show them to anyway.
 */
export default function EventPage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { profile } = useSession();
  const event = useEvent(id);
  const games = useEventGames(id, event.data?.canSee === true);
  const { refetch: refetchEvent } = event;
  const { refetch: refetchGames } = games;
  const pull = useScreenRefresh(useCallback(() => Promise.all([refetchEvent(), refetchGames()]), [refetchEvent, refetchGames]));

  if (event.isPending) return <ActivityIndicator style={{ marginTop: 60 }} color={colors.inkFaint} />;
  const e = event.data;
  if (!e) {
    return (
      <View style={{ padding: 24 }}>
        <Text style={pieces.soft}>{event.error ? event.error.message : "This event is not on Deuce any more."}</Text>
      </View>
    );
  }

  const upcoming = (games.data ?? []).filter((g) => {
    const s = gameState(g);
    return s === "open" || s === "full" || s === "playing";
  });

  return (
    <ScrollView
      style={pieces.page}
      contentContainerStyle={pieces.content}
      refreshControl={<RefreshControl {...pull} tintColor={colors.inkFaint} />}
    >
      <Stack.Screen options={{ title: "" }} />
      <Link href={{ pathname: "/organisations/[id]", params: { id: e.organiserId } }} asChild>
        <Pressable accessibilityRole="link">
          <View style={pieces.cardHead}>
            <Avatar person={{ first_name: e.organiserName, last_name: null, tint: e.tint, label: e.acronym }} size={56} />
            <View style={{ flex: 1 }}>
              <Text style={[pieces.title, { fontSize: 24, marginTop: 0 }]} accessibilityRole="header">
                {e.organiserName}
              </Text>
              {e.title ? <Text style={pieces.lead}>{e.title}</Text> : null}
            </View>
          </View>
        </Pressable>
      </Link>

      <View style={[pieces.chips, { marginTop: 16 }]}>
        <StatusChip label={sportsLabel(e.sports)} />
        {e.state === "active" ? (
          <StatusChip label={`${e.spotsLeft} / ${e.spotsTotal} places free`} tone={e.spotsLeft > 0 ? "live" : "plain"} />
        ) : null}
        <StatusChip
          label={e.visibility === "members" ? "Members only" : "Open to all players"}
          tone={e.visibility === "members" ? "accent" : "plain"}
        />
        {e.state === "cancelled" ? <StatusChip label="Cancelled" tone="danger" /> : null}
        {e.state === "past" ? <StatusChip label="Past" /> : null}
      </View>

      <Text style={[pieces.lead, { marginTop: 20 }]}>{e.description}</Text>
      {e.rules ? (
        <>
          <Text style={[pieces.eyebrow, { marginTop: 24 }]}>Rules</Text>
          <Text style={[pieces.soft, { marginTop: 6 }]}>{e.rules}</Text>
        </>
      ) : null}

      <Text style={[pieces.eyebrow, { marginTop: 32 }]}>Games</Text>
      {e.removed ? (
        <Text style={[pieces.soft, { marginTop: 8 }]}>
          {e.organiserName} removed you from this event, so you cannot join its games.
        </Text>
      ) : !e.canSee ? (
        <View style={pieces.card}>
          <Text style={pieces.soft}>
            This event is for members of {e.organiserName}. Once they accept you, its games appear here and you can join
            them.
          </Text>
          <Button
            label={`Ask to join ${e.organiserName}`}
            onPress={() => router.push({ pathname: "/organisations/[id]", params: { id: e.organiserId } })}
          />
        </View>
      ) : games.isPending ? (
        <ActivityIndicator style={{ marginTop: 20 }} color={colors.inkFaint} />
      ) : upcoming.length === 0 ? (
        <Text style={[pieces.soft, { marginTop: 8 }]}>No games still to play.</Text>
      ) : (
        upcoming.map((g) => <EventGame key={g.id} game={g} userId={profile?.id} />)
      )}
    </ScrollView>
  );
}

function EventGame({ game: g, userId }: { game: Game; userId: string | undefined }) {
  const seat = useSeatAction(g.id);
  const isIn = g.players.some((p) => p.player_id === userId);
  const left = g.spots - g.taken;
  const s = gameState(g);
  const open = () => router.push({ pathname: "/games/[id]", params: { id: g.id } });

  return (
    <View style={pieces.card}>
      <Pressable accessibilityRole="link" onPress={open}>
        <Text style={styles.what}>
          {g.sport === "tennis" ? "Tennis" : "Padel"} · {formatTime(g.starts_at)} at {g.venue.name}
        </Text>
        <Text style={pieces.small}>
          {formatFullDate(g.starts_at)} · {g.minutes} min · {formatPrice(g.price_cents)} · {left} of {g.spots} places free
        </Text>
      </Pressable>
      {isIn ? (
        <StatusChip label="You are in" tone="accent" />
      ) : s === "playing" ? (
        <StatusChip label="Playing now" tone="live" />
      ) : left > 0 ? (
        <Button
          label="Join"
          pending={seat.isPending}
          onPress={() =>
            seat.mutate(
              { kind: "join" },
              {
                onSuccess: (r) => {
                  if (r.message) Alert.alert("Joined", r.message);
                },
                onError: (err) => Alert.alert("Not joined", err instanceof ApiError ? err.message : "We could not add you just now."),
              },
            )
          }
        />
      ) : (
        <Button variant="quiet" label="Full: wait for a place" onPress={open} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  what: { fontSize: 15, fontWeight: "600", color: colors.ink },
});
