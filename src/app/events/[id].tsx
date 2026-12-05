import { Link, router, Stack, useLocalSearchParams } from "expo-router";
import { useCallback } from "react";
import { ActivityIndicator, Alert, Pressable, RefreshControl, ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { SymbolView } from "expo-symbols";

import { RoundButton } from "@/components/flow";
import { eventTag, Mono, PlacesBar } from "@/components/org-pieces";
import { StatusChip } from "@/components/status-chip";
import { Text } from "@/components/text";
import { Button, text } from "@/components/ui";
import { colors, lift } from "@/constants/theme";
import { ApiError } from "@/lib/api";
import { sportsLabel, useEvent } from "@/lib/events";
import { formatDay, formatPrice, formatTime } from "@/lib/format";
import { useEventGames, useSeatAction, type Game } from "@/lib/games";
import { gameState } from "@/lib/lifecycle";
import { membershipStatus, useOrganisation } from "@/lib/organisations";
import { useScreenRefresh } from "@/lib/refresh";
import { useSession } from "@/lib/session";

/**
 * AN EVENT'S PAGE, the website's (00047): the event, its rules, how full it is,
 * and the games with Join. A player sees and joins the games only when the
 * event is open to all players or they are a member of the organiser;
 * otherwise the page says how to become one. The games come through the games
 * policy, so the list is empty for anybody the database would not show them to.
 */
export default function EventPage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { profile } = useSession();
  const insets = useSafeAreaInsets();
  const event = useEvent(id);
  const games = useEventGames(id, event.data?.canSee === true);
  const organiser = useOrganisation(event.data?.organiserId);
  const { refetch: refetchEvent } = event;
  const { refetch: refetchGames } = games;
  const pull = useScreenRefresh(useCallback(() => Promise.all([refetchEvent(), refetchGames()]), [refetchEvent, refetchGames]));
  const back = () => (router.canGoBack() ? router.back() : router.navigate("/events"));

  const e = event.data;
  if (!e) {
    return (
      <View style={styles.page}>
        <Stack.Screen options={{ headerShown: false }} />
        <View style={[styles.hero, { paddingTop: insets.top + 8, paddingBottom: 30 }]}>
          <RoundButton icon="chevron.left" label="Back" onPress={back} dark />
        </View>
        {event.isPending ? (
          <ActivityIndicator style={{ marginTop: 40 }} color={colors.inkFaint} />
        ) : (
          <Text style={[text.body, { padding: 24 }]}>{event.error ? event.error.message : "This event is not on Deuce any more."}</Text>
        )}
      </View>
    );
  }

  const upcoming = (games.data ?? []).filter((g) => {
    const s = gameState(g);
    return s === "open" || s === "full" || s === "playing";
  });
  const taken = e.spotsTotal - e.spotsLeft;
  const tag = eventTag({ ...e, canSee: true });
  const member = membershipStatus(organiser.data?.my_status ?? null) === "member";

  return (
    <View style={styles.page}>
      <Stack.Screen options={{ headerShown: false }} />
      <ScrollView
        contentContainerStyle={{
          paddingBottom: Math.max(insets.bottom, 16) + 24,
        }}
        refreshControl={<RefreshControl {...pull} tintColor={colors.ink} />}
      >
        <View style={[styles.hero, { paddingTop: insets.top + 8 }]}>
          <View style={styles.ringBig} />
          <View style={styles.ringSmall} />
          <View style={styles.heroTop}>
            <RoundButton icon="chevron.left" label="Back" onPress={back} dark />
            <StatusChip label={`${sportsLabel(e.sports)} · ${e.visibility === "members" ? "members only" : "open to all"}`} tone="ink" />
          </View>
          <Text style={styles.eyebrow}>{e.title ? e.organiserName : "Event"}</Text>
          <Text style={styles.title} accessibilityRole="header">
            {e.title ?? e.organiserName}
          </Text>
          {e.state === "active" && upcoming[0] ? (
            <Text style={styles.when}>
              {upcoming.length} {upcoming.length === 1 ? "game" : "games"} · from {formatDay(upcoming[0].starts_at)},{" "}
              {formatTime(upcoming[0].starts_at)}
            </Text>
          ) : null}
          {e.state !== "active" ? (
            <View style={{ flexDirection: "row", marginTop: 14 }}>
              <StatusChip label={e.state === "cancelled" ? "Cancelled" : "Past"} tone={e.state === "cancelled" ? "danger" : "plain"} />
            </View>
          ) : null}
        </View>

        <View style={styles.body}>
          <Link
            href={{
              pathname: "/organisations/[id]",
              params: { id: e.organiserId },
            }}
            asChild
          >
            <Pressable accessibilityRole="link">
              <View style={[styles.card, styles.orgCard]}>
                <Mono name={e.organiserName} acronym={e.acronym} tint={e.tint} size={44} lit={member} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.orgName} numberOfLines={1}>
                    {e.organiserName}
                  </Text>
                  <Text style={text.small}>{member ? "You're a member" : "The organisation running this event"}</Text>
                </View>
                <SymbolView name="chevron.right" size={15} weight="semibold" tintColor={colors.inkFaint} />
              </View>
            </Pressable>
          </Link>

          <Text style={styles.description}>{e.description}</Text>

          {e.rules ? (
            <View style={[styles.card, { gap: 6 }]}>
              <Text style={text.eyebrow}>Rules</Text>
              <Text style={text.body}>{e.rules}</Text>
            </View>
          ) : null}

          {e.state === "active" ? (
            <View style={styles.card}>
              <View style={styles.placesHead}>
                <View style={styles.placesCount}>
                  <Text style={styles.placesBig}>{taken}</Text>
                  <Text style={styles.placesOf}>of {e.spotsTotal} places</Text>
                </View>
                <StatusChip label={tag.label} tone={tag.tone} />
              </View>
              <View style={{ marginTop: 12 }}>
                <PlacesBar taken={taken} total={e.spotsTotal} height={8} />
              </View>
            </View>
          ) : null}

          <Text style={styles.h2} accessibilityRole="header">
            Games
          </Text>
          {e.removed ? (
            <Text style={text.body}>{e.organiserName} removed you from this event, so you cannot join its games.</Text>
          ) : !e.canSee ? (
            <View style={[styles.card, { gap: 12 }]}>
              <Text style={text.body}>
                This event is for members of {e.organiserName}. Once they accept you, its games appear here and you can join them.
              </Text>
              <Button
                label={`Ask to join ${e.organiserName}`}
                onPress={() =>
                  router.push({
                    pathname: "/organisations/[id]",
                    params: { id: e.organiserId },
                  })
                }
              />
            </View>
          ) : games.isPending ? (
            <ActivityIndicator style={{ marginTop: 12 }} color={colors.inkFaint} />
          ) : upcoming.length === 0 ? (
            <Text style={text.body}>No games still to play.</Text>
          ) : (
            <View style={{ gap: 10 }}>
              {upcoming.map((g) => (
                <EventGame key={g.id} game={g} userId={profile?.id} />
              ))}
            </View>
          )}
        </View>
      </ScrollView>
    </View>
  );
}

function EventGame({ game: g, userId }: { game: Game; userId: string | undefined }) {
  const seat = useSeatAction(g.id);
  const isIn = g.players.some((p) => p.player_id === userId);
  const left = g.spots - g.taken;
  const s = gameState(g);
  const open = () => router.push({ pathname: "/games/[id]", params: { id: g.id } });

  return (
    <View style={[styles.card, { gap: 12 }]}>
      <Pressable accessibilityRole="link" onPress={open} style={styles.gameRow}>
        <View style={styles.gameWhen}>
          <Text style={styles.gameDay}>{formatDay(g.starts_at)}</Text>
          <Text style={styles.gameTime}>{formatTime(g.starts_at)}</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.gameWhat} numberOfLines={1}>
            {g.sport === "tennis" ? "Tennis" : "Padel"} at {g.venue.name}
          </Text>
          <Text style={text.small}>
            {g.minutes} min · {formatPrice(g.price_cents)} · {left} of {g.spots} places free
          </Text>
        </View>
        <SymbolView name="chevron.right" size={14} weight="semibold" tintColor={colors.inkFaint} />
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
        <Button variant="outline" label="Full: wait for a place" onPress={open} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.paper },
  hero: {
    backgroundColor: colors.court,
    paddingHorizontal: 20,
    paddingBottom: 26,
    borderBottomLeftRadius: 34,
    borderBottomRightRadius: 34,
    overflow: "hidden",
  },
  ringBig: {
    position: "absolute",
    right: -80,
    top: 40,
    width: 252,
    height: 252,
    borderRadius: 126,
    borderWidth: 4,
    borderColor: colors.courtDeep,
  },
  ringSmall: {
    position: "absolute",
    right: -34,
    top: 86,
    width: 160,
    height: 160,
    borderRadius: 80,
    borderWidth: 4,
    borderColor: colors.courtDeep,
  },
  heroTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  eyebrow: {
    marginTop: 28,
    fontSize: 14,
    fontWeight: "700",
    letterSpacing: 1.4,
    textTransform: "uppercase",
    color: colors.courtText,
  },
  title: {
    marginTop: 8,
    fontFamily: "display",
    fontSize: 44,
    lineHeight: 44,
    fontWeight: "800",
    letterSpacing: -2.2,
    color: colors.ink,
  },
  when: {
    marginTop: 12,
    fontFamily: "display",
    fontSize: 18,
    fontWeight: "800",
    letterSpacing: -0.5,
    color: colors.ink,
  },
  body: { paddingHorizontal: 20, paddingTop: 18, gap: 14 },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 22,
    padding: 16,
    ...lift,
  },
  orgCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 14,
  },
  orgName: { fontSize: 15, fontWeight: "700", color: colors.ink },
  description: {
    fontSize: 16,
    lineHeight: 25,
    fontWeight: "500",
    color: colors.ink,
  },
  placesHead: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  placesBig: {
    fontFamily: "display",
    fontSize: 28,
    fontWeight: "800",
    letterSpacing: -1.1,
    color: colors.ink,
  },
  placesCount: { flexDirection: "row", alignItems: "baseline", gap: 6 },
  placesOf: { fontSize: 15, fontWeight: "600", color: colors.inkFaint },
  h2: {
    marginTop: 12,
    fontFamily: "display",
    fontSize: 22,
    fontWeight: "800",
    letterSpacing: -0.8,
    color: colors.ink,
  },
  gameRow: { flexDirection: "row", alignItems: "center", gap: 14 },
  gameWhen: { width: 92 },
  gameDay: {
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 0.8,
    textTransform: "uppercase",
    color: colors.danger,
  },
  gameTime: {
    fontFamily: "display",
    fontSize: 24,
    fontWeight: "800",
    letterSpacing: -1,
    color: colors.ink,
  },
  gameWhat: { fontSize: 15, fontWeight: "700", color: colors.ink },
});
