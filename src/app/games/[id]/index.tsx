import { useQueryClient } from "@tanstack/react-query";
import { Link, router, Stack, useLocalSearchParams } from "expo-router";
import { useState, type ReactNode } from "react";
import { ActivityIndicator, Alert, Linking, Pressable, RefreshControl, ScrollView, Share, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Path, Rect } from "react-native-svg";
import { SymbolView } from "expo-symbols";

import { Avatar } from "@/components/avatar";
import { GlobeIcon, PhoneIcon, ShieldIcon } from "@/components/icons";
import { RoundButton } from "@/components/flow";
import { Bars } from "@/components/level-cards";
import { surfaceLabel } from "@/components/surface-mark";
import { Text } from "@/components/text";
import { AfterGame, AttendanceButtons } from "@/components/after-game";
import { fitsLevel, gameName, levelSpan, shortPrice, statusOf } from "@/components/game-card";
import { StatusChip } from "@/components/status-chip";
import { Button, FormError, text } from "@/components/ui";
import { colors, lift } from "@/constants/theme";
import { api, ApiError } from "@/lib/api";
import { formatDay, formatFullDate, formatPrice, formatTime, playerName, startsWithin } from "@/lib/format";
import { useGame, useMyAttendanceMarks, useSeatAction, useWaitlistPosition, type Game } from "@/lib/games";
import { canMarkAttendance, gameState } from "@/lib/lifecycle";
import { TakeDownControl } from "@/components/moderator-controls";
import { askReason } from "@/components/reason-sheet";
import { useSession } from "@/lib/session";
import { howFar, kmFromCampus, walkMinutes } from "@/lib/venue-facts";

/** The clay of the court drawing: darker than the clay accent, so white lines read on it. */
const CLAY_COURT = "#b4532a";

/**
 * ONE GAME: a night hero with the time large and the court drawn with who
 * sits where, then the facts, the host's note, the club and how far it is,
 * the players, and the one action that fits the member's place in it (join,
 * leave, the waiting list, or for the host, cancel) on a sheet at the bottom.
 * Every rule lives in the database; this screen asks and shows the sentence
 * it answers with.
 */
export default function GameScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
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

  const back = () => (router.canGoBack() ? router.back() : router.navigate("/games"));

  if (game.isPending) {
    return (
      <View style={styles.page}>
        <Stack.Screen options={{ headerShown: false }} />
        <View style={[styles.hero, { paddingTop: insets.top + 8, paddingBottom: 40 }]}>
          <RoundButton icon="chevron.left" label="Back" dark onPress={back} />
        </View>
        <ActivityIndicator style={{ marginTop: 40 }} color={colors.inkFaint} />
      </View>
    );
  }
  if (!g) {
    return (
      <View style={styles.page}>
        <Stack.Screen options={{ headerShown: false }} />
        <View style={[styles.hero, { paddingTop: insets.top + 8, paddingBottom: 40 }]}>
          <RoundButton icon="chevron.left" label="Back" dark onPress={back} />
        </View>
        <Text style={[text.body, { padding: 24 }]}>{game.error?.message ?? "This game is not here any more."}</Text>
      </View>
    );
  }

  const cancelled = g.status === "cancelled";
  const open = state === "open" || state === "full";
  // An event's game is hosted by its organiser, who has no seat (00046).
  const organiser = g.organiser;
  const by = organiser ? "organiser" : "host";
  const status = statusOf(g, seated);
  const seatedHost = g.players.find((p) => p.is_host);
  const ends = new Date(new Date(g.starts_at).getTime() + g.minutes * 60_000).toISOString();
  const fits = open && !seated && !host && fitsLevel(g, profile);

  return (
    <View style={styles.page}>
      <Stack.Screen options={{ headerShown: false }} />
      <ScrollView
        contentContainerStyle={{ paddingBottom: 40 }}
        refreshControl={
          <RefreshControl
            refreshing={game.isRefetching}
            onRefresh={() => void Promise.all([game.refetch(), position.refetch()])}
            tintColor={colors.onBandSoft}
          />
        }
      >
        <Hero
          game={g}
          top={insets.top}
          status={status}
          ends={ends}
          seatedMe={seated}
          joinable={open && !seated && !host && !full}
          onBack={back}
        />

        <View style={styles.body}>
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

          {fits ? (
            <View style={styles.fits}>
              <SymbolView name="checkmark.circle.fill" size={20} tintColor={colors.courtText} />
              <Text style={styles.fitsText}>Fits your level.</Text>
            </View>
          ) : null}

          {g.event && organiser ? (
            <Text style={[text.body, { marginBottom: 12 }]}>
              Part of{" "}
              <Text style={text.link} onPress={() => router.push({ pathname: "/events/[id]", params: { id: g.event!.id } })}>
                {g.event.title ?? "the event"}
              </Text>
              {g.event.visibility === "members" ? <Text style={{ color: colors.inkFaint }}>, for members only</Text> : null}
            </Text>
          ) : null}

          <View style={styles.grid}>
            <Tile label="Level" value={levelSpan(g.level_min, g.level_max).replace("–", " to ")}>
              <View style={{ marginTop: 8 }}>
                <Bars level={0} range={[g.level_min, g.level_max]} />
              </View>
            </Tile>
            <Tile label="Price each" value={shortPrice(g.price_cents)} note="Paid at the club" />
            <Tile label="Surface" value={surfaceLabel(g.surface)} note={g.indoor ? "Indoor court" : "Outdoor court"} />
            {/* "Not yet" only while it could still be booked: a played game read "Not yet". */}
            <Tile label="Court" value={g.court_booked ? "Booked" : open ? "Not yet" : "Not booked"} note={`${g.minutes} min`} />
          </View>
          <Text style={[text.small, { marginTop: 10 }]}>
            Paid at the club, as the {by} set it. Nothing is paid through Deuce and Deuce takes no cut.
          </Text>

          {organiser ? (
            <Link href={{ pathname: "/organisations/[id]", params: { id: organiser.id } }} asChild>
              <Pressable accessibilityRole="link">
                <View style={[styles.card, styles.hostRow]}>
                  <Avatar
                    person={{ first_name: organiser.name, last_name: null, tint: organiser.tint ?? 0, label: organiser.acronym }}
                    size={44}
                  />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.cardTitle}>{organiser.name}</Text>
                    <Text style={text.small}>Organiser</Text>
                  </View>
                  <SymbolView name="chevron.right" size={14} tintColor={colors.inkFaint} />
                </View>
              </Pressable>
            </Link>
          ) : g.event_id ? (
            // The organiser deleted its account (00049); the played game stays.
            <Text style={[text.small, { marginTop: 14 }]}>Organiser deleted</Text>
          ) : null}

          {g.note ? (
            <View style={styles.card}>
              <Text style={styles.eyebrow}>{organiser ? "From the organiser" : "From the host"}</Text>
              {!organiser && seatedHost ? (
                <View style={[styles.hostRow, { marginBottom: 10 }]}>
                  <Avatar person={seatedHost.profile} size={36} />
                  <Text style={styles.cardTitle}>{playerName(seatedHost.profile)}</Text>
                </View>
              ) : null}
              <Text style={styles.note}>“{g.note}”</Text>
            </View>
          ) : null}

          <Venue game={g} />

          {g.provides.length > 0 ? (
            <View style={{ marginTop: 18 }}>
              <Text style={styles.eyebrow}>{organiser ? "Organiser brings" : "Host brings"}</Text>
              <View style={styles.bringing}>
                {g.provides.map((thing) => (
                  <View key={thing} style={styles.bring}>
                    <Text style={styles.bringText}>{thing}</Text>
                  </View>
                ))}
              </View>
            </View>
          ) : null}

          {seated && !cancelled ? (
            <Link href={{ pathname: "/games/[id]/thread", params: { id: g.id } }} asChild>
              <Pressable accessibilityRole="button" style={styles.threadLink}>
                <Text style={styles.threadTitle}>The game thread</Text>
                <Text style={[text.small, { color: colors.onBandSoft }]}>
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
                <Text style={[text.small, { color: colors.onBandSoft }]}>
                  Readable only if somebody reported this game. Hold a message to remove it.
                </Text>
              </Pressable>
            </Link>
          ) : null}

          <View style={styles.card}>
            <Text style={styles.eyebrow}>
              Who is playing · {g.taken} of {g.spots}
              {g.waiting > 0 ? ` · ${g.waiting} waiting` : ""}
            </Text>
            {[...g.players]
              .sort((a, b) => Number(b.is_host) - Number(a.is_host))
              .map((p) => (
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
                        <StatusChip label="Host" tone="ink" />
                      ) : null}
                    </Pressable>
                  </Link>
                  {host && !p.is_host && p.player_id !== profile?.id && open ? (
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
          </View>

          {seated && state && !["open", "full", "playing", "cancelled"].includes(state) ? (
            <AfterGame game={g} state={state} userId={profile!.id} />
          ) : null}
          {!seated && !host && open ? (
            <View style={styles.card}>
              <View style={styles.meetingHead}>
                <ShieldIcon size={16} color={colors.courtText} />
                <Text style={styles.cardTitle}>Meeting somebody new</Text>
              </View>
              <Text style={text.body}>Everybody here has a verified Bocconi mailbox, and a record you can read above.</Text>
              <Text style={text.body}>Arrange everything in the game thread. Nobody needs your phone number.</Text>
              <Text style={text.body}>Meet at the court. Deuce games happen at booked venues, never anywhere private.</Text>
            </View>
          ) : null}
          {state && !open ? <GameOver state={state} /> : null}

          {/* Reporting goes through the host's record, as on the website. */}
          {!seated && !host && seatedHost && seatedHost.player_id !== profile?.id ? (
            <Pressable
              accessibilityRole="link"
              hitSlop={8}
              onPress={() =>
                router.push({
                  pathname: "/report",
                  params: { subjectId: seatedHost.player_id, gameId: g.id, name: playerName(seatedHost.profile) },
                })
              }
            >
              <Text style={styles.report}>Something doesn&apos;t feel right? Report the host</Text>
            </Pressable>
          ) : null}

          {/* Only a moderator, and only while the game can still be taken down (00027). */}
          {profile?.is_moderator && !cancelled && state !== "played" ? <TakeDownControl gameId={g.id} /> : null}
        </View>
      </ScrollView>

      {open ? (
        <View style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, 12) }]}>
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
    </View>
  );
}

/** The night top: back and share, what and when, the time large, and the court with its seats. */
function Hero({
  game: g,
  top,
  status,
  ends,
  seatedMe,
  joinable,
  onBack,
}: {
  game: Game;
  top: number;
  status: ReturnType<typeof statusOf>;
  ends: string;
  seatedMe: boolean;
  joinable: boolean;
  onBack: () => void;
}) {
  const sport = g.sport === "padel" ? "Padel" : "Tennis";
  const left = Math.max(0, g.spots - g.taken);
  const players = [...g.players].sort((a, b) => Number(b.is_host) - Number(a.is_host));
  // Who sits where: the host first, then the others, then the open seats.
  const seats = Array.from({ length: g.spots }, (_, i) => players[i] ?? null);
  const half = Math.ceil(g.spots / 2);
  const showSeats = g.status !== "cancelled";

  return (
    <View style={[styles.hero, { paddingTop: top + 8 }]}>
      <View style={styles.heroTop}>
        <RoundButton icon="chevron.left" label="Back" dark onPress={onBack} />
        <RoundButton icon="square.and.arrow.up" label="Share this game" dark onPress={() => shareGame(g)} />
      </View>

      <View style={styles.heroTags}>
        <View style={styles.darkTag}>
          <Text style={styles.darkTagText}>
            {sport} · {g.spots === 2 ? "Singles" : "Doubles"}
          </Text>
        </View>
        <View style={styles.darkTag}>
          <Text style={styles.darkTagText}>{formatDay(g.starts_at)}</Text>
        </View>
        <StatusChip label={status.label} tone={status.tone === "ink" ? "live" : status.tone} />
      </View>

      <Text style={styles.heroTime}>{formatTime(g.starts_at)}</Text>
      <Text style={styles.heroLength}>
        {g.minutes} min · until {formatTime(ends)}
      </Text>
      <Text style={styles.heroTitle} accessibilityRole="header">
        {gameName(g)}
      </Text>

      {showSeats ? (
        <>
          <View style={styles.court} accessible accessibilityLabel={`${g.taken} of ${g.spots} players, ${left} ${left === 1 ? "spot" : "spots"} open`}>
            <Svg width="100%" height="100%" viewBox="0 0 320 150" preserveAspectRatio="none" style={StyleSheet.absoluteFill}>
              <Rect x={14} y={12} width={292} height={126} stroke="#ffffff" strokeOpacity={0.75} strokeWidth={2} fill="none" />
              <Path d="M14 30H306M14 120H306M160 12V138" stroke="#ffffff" strokeOpacity={0.5} strokeWidth={1.5} fill="none" />
              <Path d="M14 75H306" stroke="#ffffff" strokeWidth={3} fill="none" />
            </Svg>
            <View style={styles.courtHalf}>
              {seats.slice(0, half).map((p, i) => (
                <Seat key={`a${i}`} player={p} you={!p && joinable && i === g.taken} host={!!p?.is_host} />
              ))}
            </View>
            <View style={styles.courtHalf}>
              {seats.slice(half).map((p, i) => (
                <Seat key={`b${i}`} player={p} you={!p && joinable && half + i === g.taken} host={!!p?.is_host} />
              ))}
            </View>
          </View>
          <Text style={styles.courtNote}>
            {g.taken} of {g.spots} players ·{" "}
            {left === 0 ? (seatedMe ? "you are in" : "full") : `${left} ${left === 1 ? "spot" : "spots"} open`}
          </Text>
        </>
      ) : null}
    </View>
  );
}

function Seat({ player, you, host }: { player: Game["players"][number] | null; you: boolean; host: boolean }) {
  return (
    <View style={styles.seat} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
      {player ? (
        <View style={styles.seatRing}>
          <Avatar person={player.profile} size={38} />
        </View>
      ) : (
        <View style={[styles.seatOpen, you && { borderColor: colors.court }]}>
          <Text style={[styles.seatQ, you && { color: colors.court }]}>?</Text>
        </View>
      )}
      <Text style={styles.seatName} numberOfLines={1}>
        {player ? `${player.profile.first_name ?? "Player"}${host ? " · host" : ""}` : you ? "You?" : "Open"}
      </Text>
    </View>
  );
}

/** The club: its name, how far from campus, directions, and its phone and booking site. */
function Venue({ game: g }: { game: Game }) {
  const far = howFar(g.venue);
  const walk = walkMinutes(kmFromCampus(g.venue));
  const place = `${g.venue.name}, ${g.venue.address ?? g.venue.area}`;
  return (
    <View style={styles.card}>
      <View style={styles.venueHead}>
        <View style={styles.venueIcon}>
          <SymbolView name={walk !== null ? "figure.walk" : "mappin.and.ellipse"} size={20} tintColor={colors.court} />
        </View>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={styles.cardTitle}>{g.venue.name}</Text>
          {/* The club's own travel line, below, already says how far and how
              long; the estimate here would give a second, different time. */}
          <Text style={text.small}>
            {g.venue.area}
            {far && !g.venue.travel ? ` · ${far}${walk === null ? " from campus" : ""}` : ""}
          </Text>
        </View>
      </View>
      {g.venue.address ? (
        <Pressable accessibilityRole="link" onPress={() => Linking.openURL(`https://maps.apple.com/?q=${encodeURIComponent(place)}`)}>
          <Text style={[text.link, { marginTop: 10 }]}>{g.venue.address}</Text>
        </Pressable>
      ) : null}
      {g.venue.travel ? <Text style={[text.small, { marginTop: 4 }]}>{g.venue.travel}</Text> : null}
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
      <View style={styles.contactRow}>
        <Pressable
          accessibilityRole="link"
          style={[styles.contactPill, styles.directions]}
          onPress={() => Linking.openURL(`https://maps.apple.com/?daddr=${encodeURIComponent(place)}&dirflg=${walk !== null ? "w" : "r"}`)}
        >
          <SymbolView name="arrow.triangle.turn.up.right.diamond.fill" size={16} tintColor={colors.ink} />
          <Text style={styles.contactPillText}>Directions</Text>
        </Pressable>
      </View>
      <ClubContact venue={g.venue} />
    </View>
  );
}

function Tile({ label, value, note, children }: { label: string; value: string; note?: string; children?: ReactNode }) {
  return (
    <View style={styles.tile} accessible accessibilityLabel={`${label}: ${value}${note ? `, ${note}` : ""}`}>
      <Text style={styles.tileLabel}>{label}</Text>
      <Text style={styles.tileValue}>{value}</Text>
      {note ? <Text style={styles.tileNote}>{note}</Text> : null}
      {children}
    </View>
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
          askReason({
            title: `Remove ${name}?`,
            message: "They are told, and cannot join again.",
            label: "A reason helps (optional)",
            confirmLabel: "Remove",
            keepLabel: "Keep",
            onConfirm: remove,
          })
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
            askReason({
              title: "Cancel this game?",
              message:
                "Everybody in the game is told, in the thread and in their alerts. A cancelled game cannot be reopened. Post a new one instead.",
              label: "Why? (optional, and they will see it)",
              confirmLabel: "Cancel the game",
              keepLabel: "Keep it",
              onConfirm: (reason) => run({ kind: "cancel", reason }),
            })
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
  page: { flex: 1, backgroundColor: colors.paper },
  hero: {
    backgroundColor: colors.band,
    borderBottomLeftRadius: 34,
    borderBottomRightRadius: 34,
    paddingHorizontal: 20,
    paddingBottom: 22,
  },
  heroTop: { flexDirection: "row", justifyContent: "space-between" },
  heroTags: { flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 18 },
  darkTag: { backgroundColor: colors.bandRaised, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 5 },
  darkTagText: { fontSize: 12, fontWeight: "700", color: colors.onBandSoft },
  heroTime: {
    fontFamily: "display",
    fontSize: 96,
    lineHeight: 92,
    fontWeight: "800",
    letterSpacing: -5,
    color: colors.court,
    marginTop: 14,
    fontVariant: ["tabular-nums"],
  },
  heroLength: { fontSize: 14, fontWeight: "600", color: colors.onBandSoft, marginTop: 2 },
  heroTitle: { fontFamily: "display", fontSize: 26, lineHeight: 30, fontWeight: "800", letterSpacing: -0.9, color: colors.onBand, marginTop: 8 },
  court: { height: 170, borderRadius: 18, backgroundColor: CLAY_COURT, marginTop: 20, overflow: "hidden", paddingVertical: 12 },
  courtHalf: { flex: 1, flexDirection: "row", justifyContent: "space-around", alignItems: "center" },
  seat: { alignItems: "center", gap: 3, width: 96 },
  seatRing: { borderRadius: 22, borderWidth: 2, borderColor: colors.band },
  seatOpen: {
    width: 42,
    height: 42,
    borderRadius: 21,
    borderWidth: 2,
    borderStyle: "dashed",
    borderColor: "rgba(255,255,255,0.7)",
    alignItems: "center",
    justifyContent: "center",
  },
  seatQ: { fontSize: 17, fontWeight: "800", color: colors.onBand },
  seatName: {
    fontSize: 11,
    fontWeight: "700",
    color: "#e5eee8",
    backgroundColor: colors.band,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
    overflow: "hidden",
  },
  courtNote: { fontSize: 13, fontWeight: "600", color: colors.onBandSoft, marginTop: 10, textAlign: "center" },

  body: { paddingHorizontal: 20, paddingTop: 16 },
  cancelledBox: { backgroundColor: colors.dangerWash, borderRadius: 18, padding: 14, marginBottom: 14 },
  cancelled: { fontSize: 14, lineHeight: 20, color: colors.danger },
  underline: { textDecorationLine: "underline" },
  fits: { flexDirection: "row", alignItems: "center", gap: 10, backgroundColor: colors.courtWash, borderRadius: 18, padding: 14, marginBottom: 14 },
  fitsText: { flex: 1, fontSize: 15, fontWeight: "700", color: colors.courtText },

  grid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  tile: { width: "48.4%", backgroundColor: colors.surface, borderRadius: 20, paddingVertical: 14, paddingHorizontal: 16, ...lift },
  tileLabel: { fontSize: 12, fontWeight: "600", color: colors.inkFaint },
  tileValue: { fontFamily: "display", fontSize: 20, fontWeight: "800", letterSpacing: -0.6, color: colors.ink, marginTop: 6 },
  tileNote: { fontSize: 12, fontWeight: "500", color: colors.inkFaint, marginTop: 2 },

  card: { backgroundColor: colors.surface, borderRadius: 24, padding: 16, marginTop: 14, gap: 4, ...lift },
  cardTitle: { fontFamily: "display", fontSize: 17, fontWeight: "800", letterSpacing: -0.3, color: colors.ink },
  eyebrow: { fontSize: 12, fontWeight: "700", letterSpacing: 0.6, color: colors.inkFaint, textTransform: "uppercase", marginBottom: 8 },
  hostRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  note: { fontSize: 15, lineHeight: 22, color: colors.inkSoft, fontStyle: "italic" },

  venueHead: { flexDirection: "row", alignItems: "center", gap: 12 },
  venueIcon: { width: 44, height: 44, borderRadius: 14, backgroundColor: colors.band, alignItems: "center", justifyContent: "center" },
  venueWarning: { marginTop: 8, fontSize: 13, lineHeight: 18, color: colors.warn },
  contactRow: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 12 },
  contactPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.rule,
    backgroundColor: colors.surface,
    paddingHorizontal: 14,
    paddingVertical: 9,
  },
  directions: { backgroundColor: colors.court, borderColor: colors.court },
  contactPillText: { fontSize: 15, fontWeight: "700", color: colors.ink },

  bringing: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  bring: { backgroundColor: colors.chip, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 7 },
  bringText: { fontSize: 14, fontWeight: "600", color: colors.ink },

  threadLink: { marginTop: 14, backgroundColor: colors.band, borderRadius: 24, padding: 18, gap: 6 },
  threadTitle: { fontFamily: "display", fontSize: 18, fontWeight: "800", letterSpacing: -0.4, color: colors.court },

  player: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 6 },
  playerName: { flex: 1, fontSize: 16, fontWeight: "600", color: colors.ink },
  removeRow: { alignItems: "flex-end", paddingBottom: 8, gap: 4 },
  removeText: { fontSize: 14, fontWeight: "600", color: colors.danger },
  meetingHead: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 4 },
  over: { marginTop: 14, padding: 16, borderRadius: 24, backgroundColor: colors.surface, gap: 8, ...lift },
  report: { marginTop: 22, textAlign: "center", fontSize: 14, fontWeight: "600", color: colors.inkFaint, textDecorationLine: "underline" },

  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 20,
    paddingTop: 16,
    gap: 6,
    shadowColor: colors.ink,
    shadowOpacity: 0.12,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: -6 },
  },
  inText: { fontFamily: "display", fontSize: 18, fontWeight: "800", letterSpacing: -0.4, color: colors.ink, textAlign: "center", marginBottom: 4 },
  door: { marginTop: 6, textAlign: "center", fontSize: 14, color: colors.inkFaint, textDecorationLine: "underline" },
  likeThis: { marginTop: 10, paddingTop: 10, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.rule },
});
