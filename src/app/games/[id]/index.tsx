import { useQueryClient } from "@tanstack/react-query";
import { Link, router, Stack, useLocalSearchParams } from "expo-router";
import { useState, type ReactNode } from "react";
import { ActivityIndicator, Alert, Linking, Pressable, RefreshControl, ScrollView, Share, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { Avatar } from "@/components/avatar";
import { CalendarIcon, ClockIcon, EuroIcon, GlobeIcon, PhoneIcon, ShieldIcon, SportIcon, UsersIcon } from "@/components/icons";
import { LevelMeter } from "@/components/level-meter";
import { surfaceLabel } from "@/components/surface-mark";
import { Text } from "@/components/text";
import { AfterGame, AttendanceButtons } from "@/components/after-game";
import { statusOf } from "@/components/game-card";
import { StatusChip } from "@/components/status-chip";
import { Button, FormError, text } from "@/components/ui";
import { colors } from "@/constants/theme";
import { api, ApiError } from "@/lib/api";
import {
  formatDay,
  formatFullDate,
  formatPrice,
  formatTime,
  playerName,
  startsWithin,
} from "@/lib/format";
import { useGame, useMyAttendanceMarks, useSeatAction, useWaitlistPosition } from "@/lib/games";
import { canMarkAttendance, gameState } from "@/lib/lifecycle";
import { TakeDownControl } from "@/components/moderator-controls";
import { useSession } from "@/lib/session";

/**
 * ONE GAME: everything the feed card had, the players, and the one action
 * that fits the member's place in it (join, leave, the waiting list, or for
 * the host, cancel). Every rule lives in the database; this screen asks and
 * shows the sentence it answers with.
 */
export default function GameScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { profile } = useSession();
  const game = useGame(id);
  const g = game.data;

  const me = g?.players.find((p) => p.player_id === profile?.id);
  const seated = !!me;
  const host = !!me?.is_host || g?.host_id === profile?.id;
  const full = !!g && (g.status === "full" || g.taken >= g.spots);
  const position = useWaitlistPosition(id, !!g && !seated && full);
  const state = g ? gameState(g) : null;
  const marking = !!g && seated && canMarkAttendance(g);
  const marks = useMyAttendanceMarks(id, marking);

  if (game.isPending) {
    return <ActivityIndicator style={{ marginTop: 60 }} color={colors.inkFaint} />;
  }
  if (!g) {
    return (
      <View style={styles.center}>
        <Text style={text.body}>{game.error?.message ?? "This game is not here any more."}</Text>
      </View>
    );
  }

  const cancelled = g.status === "cancelled";
  const left = g.spots - g.taken;
  // An event's game is hosted by its organiser, who has no seat (00046).
  const organiser = g.organiser;
  const by = organiser ? "organiser" : "host";
  const status = statusOf(g, seated);

  return (
    <SafeAreaView style={styles.page} edges={["bottom"]}>
      <Stack.Screen options={{ title: g.sport === "padel" ? "Padel" : "Tennis" }} />
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={game.isRefetching}
            onRefresh={() => void Promise.all([game.refetch(), position.refetch()])}
            tintColor={colors.inkFaint}
          />
        }
      >
        {/* Said first, when it changes everything below it. */}
        {cancelled ? (
          <View style={styles.cancelledBox}>
            <Text style={styles.cancelled}>
              This game was cancelled by{" "}
              {g.cancelled_by_moderator ? "a moderator" : organiser ? organiser.name : "the host"}.
              {g.cancelled_reason ? ` “${g.cancelled_reason}”` : ""} A cancelled game cannot be reopened.{" "}
              <Text style={[styles.cancelled, styles.underline]} onPress={() => router.push("/games/new")}>
                Post a new one
              </Text>
              .
            </Text>
          </View>
        ) : null}
        <View style={styles.chips}>
          <StatusChip label={status.label} tone={status.tone} />
        </View>
        <Text style={styles.when}>
          {formatDay(g.starts_at)} · {formatTime(g.starts_at)}
        </Text>
        <Text style={styles.title}>{g.title || g.venue.name}</Text>
        {organiser ? (
          <Link href={{ pathname: "/organisations/[id]", params: { id: organiser.id } }} asChild>
            <Pressable accessibilityRole="link" style={styles.byline}>
              <Avatar
                person={{ first_name: organiser.name, last_name: null, tint: organiser.tint ?? 0, label: organiser.acronym }}
                size={30}
              />
              <Text style={text.body}>
                Organised by <Text style={text.link}>{organiser.name}</Text>
              </Text>
            </Pressable>
          </Link>
        ) : g.event_id ? (
          // The organiser deleted its account (00049); the played game stays.
          <Text style={[text.small, { marginTop: 8 }]}>Organiser deleted</Text>
        ) : null}
        {g.event && organiser ? (
          <Text style={[text.body, { marginTop: 6 }]}>
            Part of{" "}
            <Text style={text.link} onPress={() => router.push({ pathname: "/events/[id]", params: { id: g.event!.id } })}>
              {g.event.title ?? "the event"}
            </Text>
            {g.event.visibility === "members" ? <Text style={{ color: colors.inkFaint }}>, for members only</Text> : null}
          </Text>
        ) : null}

        <View style={styles.facts}>
          <View style={styles.levelFact}>
            <UsersIcon size={18} color={colors.inkFaint} />
            <LevelMeter min={g.level_min} max={g.level_max} />
          </View>
          <Fact icon={<EuroIcon size={18} color={colors.inkFaint} />} label="Cost" value={formatPrice(g.price_cents)} />
          <Fact icon={<ClockIcon size={18} color={colors.inkFaint} />} label="Length" value={`${g.minutes} min`} />
          <Fact icon={<SportIcon sport={g.sport} size={18} color={colors.inkFaint} />} label="Surface" value={`${surfaceLabel(g.surface)}, ${g.indoor ? "indoor" : "outdoor"}`} />
          <Fact icon={<CalendarIcon size={18} color={colors.inkFaint} />} label="Court booked" value={g.court_booked ? "Yes" : "Not yet"} />
        </View>

        <Text style={[text.small, { marginTop: 8 }]}>
          Paid at the club, as the {by} set it. Nothing is paid through Deuce and Deuce takes no cut.
        </Text>

        <View style={{ marginTop: 16 }}>
          <Button variant="quiet" label="Share this game" onPress={() => shareGame(g)} />
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Where</Text>
          <Text style={styles.strong}>{g.venue.name}</Text>
          {g.venue.address ? (
            <Pressable
              accessibilityRole="link"
              onPress={() => Linking.openURL(`https://maps.apple.com/?q=${encodeURIComponent(`${g.venue.name}, ${g.venue.address}`)}`)}
            >
              <Text style={text.link}>{g.venue.address}</Text>
            </Pressable>
          ) : (
            <Text style={text.body}>{g.venue.area}</Text>
          )}
          {g.venue.travel ? <Text style={text.small}>{g.venue.travel}</Text> : null}
          {!g.venue.is_active ? (
            <Text style={styles.venueWarning}>
              This court has been withdrawn from Deuce because we could not confirm it exists. Do not set off without
              checking with the host first.
            </Text>
          ) : !g.venue.is_verified ? (
            <Text style={styles.venueWarning}>
              This court was added by a player and has not been confirmed by a moderator. Check it exists before you set
              off.
            </Text>
          ) : null}
          <ClubContact venue={g.venue} />
        </View>

        {g.note ? (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>{organiser ? "From the organiser" : "From the host"}</Text>
            <Text style={text.body}>{g.note}</Text>
          </View>
        ) : null}
        {g.provides.length > 0 ? (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>{organiser ? "Organiser brings" : "Host brings"}</Text>
            <Text style={text.body}>{g.provides.join(", ")}</Text>
          </View>
        ) : null}

        {seated && !cancelled ? (
          <Link href={{ pathname: "/games/[id]/thread", params: { id: g.id } }} asChild>
            <Pressable accessibilityRole="button" style={styles.threadLink}>
              <Text style={styles.threadTitle}>The game thread</Text>
              <Text style={text.small}>
                {/* The privacy page promises this notice, word for word (00047). */}
                {organiser
                  ? "The organiser of this event can read this chat. Otherwise only the players in this game can."
                  : "Only the players in this game can read this."}{" "}
                It closes a day after you play, and Deuce has no direct messages at all. Nobody here gets your number.
              </Text>
            </Pressable>
          </Link>
        ) : null}
        {/* A moderator reads the thread of a reported game (00038), and can remove a message from it. */}
        {!seated && profile?.is_moderator ? (
          <Link href={{ pathname: "/games/[id]/thread", params: { id: g.id } }} asChild>
            <Pressable accessibilityRole="button" style={styles.threadLink}>
              <Text style={styles.threadTitle}>The game thread, as a moderator</Text>
              <Text style={text.small}>Readable only if somebody reported this game. Hold a message to remove it.</Text>
            </Pressable>
          </Link>
        ) : null}

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            Who is playing · {g.taken} of {g.spots}
            {g.waiting > 0 ? ` · ${g.waiting} waiting` : ""}
          </Text>
          {[...g.players].sort((a, b) => Number(b.is_host) - Number(a.is_host)).map((p) => (
            <View key={p.player_id}>
            <Link href={{ pathname: "/players/[id]", params: { id: p.player_id, gameId: g.id } }} asChild>
            <Pressable accessibilityRole="button" style={styles.player}>
              <Avatar person={p.profile} />
              <Text style={styles.playerName}>
                {playerName(p.profile)}
                {p.player_id === profile?.id ? " (you)" : ""}
              </Text>
              {marking && p.player_id !== profile?.id ? (
                <AttendanceButtons gameId={g.id} playerId={p.player_id} mine={marks.data?.get(p.player_id) ?? null} />
              ) : p.is_host ? (
                <Text style={styles.hostTag}>Host</Text>
              ) : null}
            </Pressable>
            </Link>
            {host && !p.is_host && p.player_id !== profile?.id && (state === "open" || state === "full") ? (
              <RemovePlayer gameId={g.id} playerId={p.player_id} name={playerName(p.profile)} />
            ) : null}
            </View>
          ))}
          {marking ? (
            <Text style={[text.small, { marginTop: 8 }]}>
              Say who turned up, too. Anybody who played can answer, a no-show only counts when two of you agree, and
              reliability on Deuce depends on it. You have a week.
            </Text>
          ) : null}
          {state === "open" || state === "full" ? Array.from({ length: Math.max(0, left) }).map((_, i) => (
            <View key={`open-${i}`} style={styles.player}>
              <View style={styles.avatarOpen} />
              <Text style={[styles.playerName, { color: colors.inkFaint }]}>Open place</Text>
            </View>
          )) : null}
        </View>

        {seated && state && !["open", "full", "playing", "cancelled"].includes(state) ? (
          <AfterGame game={g} state={state} userId={profile!.id} />
        ) : null}
        {!seated && !host && (state === "open" || state === "full") ? (
          <View style={styles.meeting}>
            <View style={styles.meetingHead}>
              <ShieldIcon size={16} color={colors.courtText} />
              <Text style={styles.meetingTitle}>Meeting somebody new</Text>
            </View>
            <Text style={text.body}>Everybody here has a verified Bocconi mailbox, and a record you can read above.</Text>
            <Text style={text.body}>Arrange everything in the game thread. Nobody needs your phone number.</Text>
            <Text style={text.body}>Meet at the court. Deuce games happen at booked venues, never anywhere private.</Text>
          </View>
        ) : null}
        {state && state !== "open" && state !== "full" ? <GameOver state={state} /> : null}

        {/* Only a moderator, and only while the game can still be taken down (00027). */}
        {profile?.is_moderator && !cancelled && state !== "played" ? <TakeDownControl gameId={g.id} /> : null}
      </ScrollView>

      {state === "open" || state === "full" ? (
        <View style={styles.footer}>
          <Actions
            gameId={g.id}
            seated={seated}
            host={host}
            full={full}
            startsSoon={startsWithin(g.starts_at, 3)}
            position={position.data ?? null}
            waiting={g.waiting}
            sport={g.sport}
            levelMin={g.level_min}
            levelMax={g.level_max}
            price={formatPrice(g.price_cents)}
          />
        </View>
      ) : null}
    </SafeAreaView>
  );
}

/**
 * The iOS share sheet with the shared link and the same wording the website
 * shows under it. The club is left out, as it is for anyone without an account.
 */
function shareGame(g: {
  id: string;
  title: string | null;
  starts_at: string;
  sport: string;
  level_min: number;
  level_max: number;
  spots: number;
  taken: number;
  price_cents: number;
  venue: { area: string };
}) {
  const heading = g.title ?? `${g.sport === "padel" ? "Padel" : "Tennis"} at ${formatTime(g.starts_at)}`;
  const level = g.level_min === g.level_max ? `Level ${g.level_min}` : `Level ${g.level_min} to ${g.level_max}`;
  const left = g.spots - g.taken;
  const seats = left > 0 ? `${left} of ${g.spots} seats free` : "Full";
  const description = `${formatFullDate(g.starts_at)}, ${formatTime(g.starts_at)}. ${level}, ${g.venue.area}, ${formatPrice(g.price_cents)}. ${seats}. For Bocconi students.`;
  Share.share({ message: `${heading} · Deuce\n${description}`, url: `https://deucematch.uk/games/${g.id}` }).catch(() => {});
}

/**
 * The host's Remove, before the game starts: the website's wording, with a
 * reason that is optional. remove_player() in the database decides who may.
 */
function RemovePlayer({ gameId, playerId, name }: { gameId: string; playerId: string; name: string }) {
  const client = useQueryClient();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function remove(reason: string) {
    setError(null);
    setPending(true);
    try {
      await api("POST", `/games/${gameId}/remove`, { playerId, reason });
      client.invalidateQueries({ queryKey: ["game", gameId] });
      client.invalidateQueries({ queryKey: ["feed"] });
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "We could not reach Deuce. Check your connection.");
    } finally {
      setPending(false);
    }
  }

  return (
    <View style={styles.removeRow}>
      <FormError message={error} />
      <Pressable
        accessibilityRole="button"
        disabled={pending}
        onPress={() =>
          Alert.prompt(
            `Remove ${name}?`,
            "They are told, and cannot join again. A reason helps (optional).",
            [
              { text: "Keep", style: "cancel" },
              { text: "Remove", style: "destructive", onPress: (reason?: string) => remove(reason?.trim() ?? "") },
            ],
            "plain-text",
          )
        }
      >
        <Text style={styles.removeText}>{pending ? "Removing…" : "Remove"}</Text>
      </Pressable>
    </View>
  );
}

/**
 * The club's phone and booking site, as the website shows them under "Where":
 * tap to call, or open the booking site. Where either is missing, say so.
 */
function ClubContact({
  venue,
}: {
  venue: { phone: string | null; booking_url: string | null; contact_source: string | null };
}) {
  let site: string | null = null;
  try {
    site = venue.booking_url ? new URL(venue.booking_url).host.replace(/^www\./, "") : null;
  } catch {
    site = null;
  }
  const missing = [!venue.phone && "phone number", !site && "booking site"].filter(Boolean).join(" or ");
  return (
    <View style={{ marginTop: 10, gap: 6 }}>
      {site || venue.phone ? (
        <View style={styles.contactRow}>
          {venue.booking_url && site ? (
            <Pressable accessibilityRole="link" style={styles.contactPill} onPress={() => Linking.openURL(venue.booking_url!)}>
              <GlobeIcon size={16} />
              <Text style={styles.contactPillText}>Book on {site}</Text>
            </Pressable>
          ) : null}
          {venue.phone ? (
            <Pressable
              accessibilityRole="link"
              style={styles.contactPill}
              onPress={() => Linking.openURL(`tel:${venue.phone!.replace(/\s/g, "")}`)}
            >
              <PhoneIcon size={16} />
              <Text style={styles.contactPillText}>{venue.phone}</Text>
            </Pressable>
          ) : null}
        </View>
      ) : null}
      {missing ? <Text style={text.small}>We do not have this club&apos;s {missing} yet.</Text> : null}
      {venue.contact_source && (site || venue.phone) ? <Text style={text.small}>{venue.contact_source}</Text> : null}
    </View>
  );
}

function Fact({ icon, label, value }: { icon: ReactNode; label: string; value: string }) {
  return (
    <View style={styles.fact}>
      {icon}
      <Text style={styles.factLabel}>{label}</Text>
      <Text style={styles.factValue}>{value}</Text>
    </View>
  );
}

type ActionsProps = {
  gameId: string;
  seated: boolean;
  host: boolean;
  full: boolean;
  startsSoon: boolean;
  position: number | null;
  waiting: number;
  sport: "tennis" | "padel";
  levelMin: number;
  levelMax: number;
  price: string;
};

/** Where the buttons would be, once there is nothing left to join: the website's words. */
function GameOver({ state }: { state: NonNullable<ReturnType<typeof gameState>> }) {
  const line =
    state === "cancelled"
      ? "This game is not happening."
      : state === "played"
        ? "This game has been played."
        : state === "answering"
          ? "This game is over. The players are being asked whether it happened."
          : state === "playing"
            ? "This game has already started."
            : state === "unfilled"
              ? "This game did not fill."
              : state === "not_played"
                ? "This game did not happen."
                : "This game was never confirmed.";
  const next = state === "cancelled" ? "Find another" : state === "answering" || state === "playing" ? null : "See what is on this week";
  return (
    <View style={styles.over}>
      <Text style={text.body}>{line}</Text>
      {next ? <Button variant="quiet" label={next} onPress={() => router.navigate("/games")} /> : null}
    </View>
  );
}

/** The one thing to do next, with the website's wording and its safeguards. */
function Actions({ gameId, seated, host, full, startsSoon, position, waiting, sport, levelMin, levelMax, price }: ActionsProps) {
  const { profile } = useSession();
  const myLevel = sport === "tennis" ? profile?.tennis_level : profile?.padel_level;
  const action = useSeatAction(gameId);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const run = (a: Parameters<typeof action.mutate>[0]) => {
    setError(null);
    setNotice(null);
    action.mutate(a, {
      onSuccess: (r) => r.message && setNotice(r.message),
      onError: (e) => setError(e instanceof ApiError ? e.message : "We could not reach Deuce. Check your connection."),
    });
  };

  const pending = action.isPending;

  if (host) {
    return (
      <>
        <FormError message={error} />
        <Text style={[text.small, { marginBottom: 8 }]}>You are hosting this game.</Text>
        <Button label="Edit the game" onPress={() => router.push({ pathname: "/games/new", params: { edit: gameId } })} />
        <Button
          variant="quiet"
          label="Cancel this game"
          pending={pending}
          onPress={() =>
            Alert.prompt(
              "Cancel this game?",
              "Everybody in the game is told, in the thread and in their alerts. A cancelled game cannot be reopened. Post a new one instead. Why? (optional, and they will see it)",
              [
                { text: "Keep it", style: "cancel" },
                { text: "Cancel the game", style: "destructive", onPress: (reason?: string) => run({ kind: "cancel", reason }) },
              ],
              "plain-text",
            )
          }
        />
      </>
    );
  }

  if (seated) {
    const leave = () =>
      startsSoon
        ? Alert.alert(
            "Leave this game?",
            "This game starts within three hours. Leaving now tells the host straight away and goes on your record as a late withdrawal.",
            [
              { text: "Stay", style: "cancel" },
              { text: "Yes, leave the game", style: "destructive", onPress: () => run({ kind: "leave" }) },
            ],
          )
        : run({ kind: "leave" });

    return (
      <>
        <FormError message={error} />
        <Text style={[styles.inText]}>You’re in this game.</Text>
        <Button variant="quiet" label="Leave this game" pending={pending} onPress={leave} />
        {/* THE DOOR (00016): a way out that costs nothing, at any notice. */}
        <Pressable
          accessibilityRole="button"
          disabled={pending}
          onPress={() =>
            Alert.alert(
              "Leave quietly?",
              "Leaves the game with nothing on your record and tells a moderator quietly. Nobody else is told anything.",
              [
                { text: "Stay", style: "cancel" },
                { text: "Leave", onPress: () => run({ kind: "leave", safety: true }) },
              ],
            )
          }
        >
          <Text style={styles.door}>Something about this does not feel right</Text>
        </Pressable>
      </>
    );
  }

  if (full) {
    return position ? (
      <>
        <FormError message={error} />
        <Text style={text.body}>
          You are number {position} on the waiting list. If a place opens you are seated automatically and told.
        </Text>
        <Button variant="quiet" label="Leave the waiting list" pending={pending} onPress={() => run({ kind: "leaveWaitlist" })} />
        <PostLikeThis />
      </>
    ) : (
      <>
        <FormError message={error} />
        {notice ? <Text style={text.body}>{notice}</Text> : null}
        <Text style={[text.small, { marginBottom: 8 }]}>
          Every seat is taken.{" "}
          {waiting > 0
            ? `${waiting} ${waiting === 1 ? "person is" : "people are"} waiting for one.`
            : "Nobody is waiting for one yet."}{" "}
          If somebody drops out, the longest waiter goes in automatically.
        </Text>
        <Button label="Join the waiting list" pending={pending} onPress={() => run({ kind: "joinWaitlist" })} />
        <PostLikeThis />
      </>
    );
  }

  if (myLevel === null) {
    return (
      <>
        <Text style={[text.body, { marginBottom: 8 }]}>
          You have not set a {sport} level yet, so Deuce cannot put you in this game. Add one and you can join straight
          away.
        </Text>
        <Button label={`Set your ${sport} level`} onPress={() => router.push("/profile")} />
      </>
    );
  }

  if (myLevel !== undefined && (myLevel < levelMin || myLevel > levelMax)) {
    return (
      <>
        <Text style={[text.body, { marginBottom: 8 }]}>
          This game asks for level {levelMin}
          {levelMax !== levelMin ? ` to ${levelMax}` : ""}, and your {sport} level is {myLevel}. Deuce will not put you in a
          game outside its range. It is how nobody arrives to a mismatch.
        </Text>
        <Button label="Find games you fit" onPress={() => router.dismissTo("/games")} />
      </>
    );
  }

  return (
    <>
      <FormError message={error} />
      {notice ? <Text style={[text.body, { marginBottom: 8 }]}>{notice}</Text> : null}
      <Text style={[text.small, { marginBottom: 8 }]}>
        Joining opens the game thread and puts your name on the card. You can leave again, and you pay {price} at the club.
      </Text>
      <Button label="Join this game" pending={pending} onPress={() => run({ kind: "join" })} />
    </>
  );
}

/** Under a full game: it filled, so another like it probably will. */
function PostLikeThis() {
  return (
    <View style={styles.likeThis}>
      <Text style={text.small}>Or post one like it. A game at this hour on this court clearly fills.</Text>
      <Button variant="quiet" label="Post a game like this" onPress={() => router.push("/games/new")} />
    </View>
  );
}

const styles = StyleSheet.create({
  likeThis: { marginTop: 10, paddingTop: 10, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.edge },
  page: { flex: 1, backgroundColor: colors.paper },
  center: { flex: 1, alignItems: "center", justifyContent: "center", padding: 24 },
  content: { padding: 20, paddingBottom: 32 },
  when: { fontSize: 15, fontWeight: "600", color: colors.courtText, marginBottom: 4 },
  title: { fontFamily: "display", fontSize: 28, fontWeight: "700", letterSpacing: -0.5, color: colors.ink },
  cancelledBox: { backgroundColor: colors.dangerWash, borderRadius: 14, padding: 14, marginBottom: 14 },
  cancelled: { fontSize: 14, lineHeight: 20, color: colors.danger },
  underline: { textDecorationLine: "underline" },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 10 },
  byline: { flexDirection: "row", alignItems: "center", gap: 10, marginTop: 12 },
  over: { marginTop: 24, padding: 16, borderRadius: 16, backgroundColor: colors.surface, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.edge, gap: 8 },
  facts: {
    marginTop: 20,
    backgroundColor: colors.surface,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.line,
    paddingHorizontal: 16,
  },
  fact: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.line,
  },
  factLabel: { flex: 1, fontSize: 15, color: colors.inkFaint },
  levelFact: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 12, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.line },
  factValue: { flexShrink: 1, textAlign: "right", fontSize: 15, fontWeight: "600", color: colors.ink },
  section: { marginTop: 24, gap: 4 },
  sectionTitle: { fontSize: 13, fontWeight: "700", letterSpacing: 0.5, color: colors.inkFaint, textTransform: "uppercase", marginBottom: 6 },
  strong: { fontSize: 17, fontWeight: "600", color: colors.ink },
  player: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 6 },
  avatarOpen: { width: 36, height: 36, borderRadius: 18, borderWidth: 1.5, borderStyle: "dashed", borderColor: colors.edge },
  playerName: { flex: 1, fontSize: 16, color: colors.ink },
  hostTag: { fontSize: 12, fontWeight: "700", color: colors.courtText },
  footer: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 8,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.line,
    backgroundColor: colors.paper,
  },
  contactRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  contactPill: { flexDirection: "row", alignItems: "center", gap: 8, borderRadius: 999, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.surface, paddingHorizontal: 14, paddingVertical: 9 },
  contactPillText: { fontSize: 15, fontWeight: "600", color: colors.ink },
  removeRow: { alignItems: "flex-end", paddingBottom: 8, gap: 4 },
  removeText: { fontSize: 14, fontWeight: "600", color: colors.danger },
  threadLink: {
    marginTop: 24,
    backgroundColor: colors.courtWash,
    borderRadius: 18,
    padding: 16,
    gap: 4,
  },
  threadTitle: { fontSize: 17, fontWeight: "700", color: colors.ink },
  venueWarning: { marginTop: 6, fontSize: 13, lineHeight: 18, color: colors.warn },
  meeting: { marginTop: 24, backgroundColor: colors.surface, borderRadius: 18, borderWidth: 1, borderColor: colors.line, padding: 16, gap: 8 },
  meetingHead: { flexDirection: "row", alignItems: "center", gap: 8 },
  meetingTitle: { fontSize: 15, fontWeight: "600", color: colors.ink },
  inText: { fontSize: 16, fontWeight: "600", color: colors.courtText, textAlign: "center", marginBottom: 4 },
  door: { marginTop: 6, textAlign: "center", fontSize: 14, color: colors.inkFaint, textDecorationLine: "underline" },
});
