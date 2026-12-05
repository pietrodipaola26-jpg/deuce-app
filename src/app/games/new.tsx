import DateTimePicker from "@react-native-community/datetimepicker";
import { router, Stack, useLocalSearchParams } from "expo-router";
import { useMemo, useState } from "react";
import { ActivityIndicator, Keyboard, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { useQueryClient } from "@tanstack/react-query";

import { Text } from "@/components/text";
import { AddClub } from "@/components/add-club";
import { ClubDetails, ClubPicker } from "@/components/club-picker";
import { IndoorIcon, SunIcon } from "@/components/icons";
import { Screen } from "@/components/screen";
import { Chip, Field, FormError, Button, text } from "@/components/ui";
import { LEVELS } from "@/constants/levels";
import { colors } from "@/constants/theme";
import { gameName } from "@/components/game-card";
import { api, ApiError } from "@/lib/api";
import { formatCardDay, formatDay, formatLevels, formatPrice, formatTime, surfaceName, toMilanInput } from "@/lib/format";
import { useGame, type Game } from "@/lib/games";
import { useSession } from "@/lib/session";
import { defaultRoof, formatKm, kmFromCampus } from "@/lib/venue-facts";
import { useVenues } from "@/lib/venues";

/**
 * POSTING A GAME, the website's form on one screen.
 *
 * Every answer a player would otherwise ask in a group chat is a field here:
 * sport, club, time, length, level range, places, price each, whether the
 * court is booked. "Booked" has no default, as on the website (00022): the
 * host has to say. Indoor or outdoor is not asked; the database sets it from
 * the club and the date (00035). The server checks everything again.
 */
const PROVIDES = ["Balls", "A spare racquet", "Two spare racquets", "Water", "Bibs"];
const LENGTHS = [60, 75, 90, 120];
/** The hours most games start at; anything else is "Other", with the full picker. */
const HOURS = [17, 18, 19, 20];
const weekday = new Intl.DateTimeFormat("en-GB", { weekday: "short" });

/** The next two weeks, as local midnights, for the day strip. */
function nextDays(count: number): Date[] {
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  return Array.from({ length: count }, (_, i) => new Date(start.getFullYear(), start.getMonth(), start.getDate() + i));
}
const sameDay = (a: Date, b: Date) =>
  a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();

function nextEvening(): Date {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  d.setHours(18, 0, 0, 0);
  return d;
}

/**
 * One form for posting and for editing. Opened with ?edit=<id> it starts from
 * that game and saves through PATCH /games/:id, where update_game() decides
 * what may still change once players have joined.
 */
export default function GameFormScreen() {
  const { edit } = useLocalSearchParams<{ edit?: string }>();
  const existing = useGame(edit);
  if (edit && existing.isPending) return <ActivityIndicator style={{ marginTop: 60 }} color={colors.inkFaint} />;
  return (
    <>
      <Stack.Screen options={{ title: edit ? "Edit the game" : "New game" }} />
      <GameForm initial={edit ? (existing.data ?? undefined) : undefined} />
    </>
  );
}

function GameForm({ initial }: { initial?: Game }) {
  const { profile } = useSession();
  const venues = useVenues();
  const client = useQueryClient();

  // Only a sport the host has a level for, as on the website: the levels of the
  // game are set around the host's own.
  const playable = (["tennis", "padel"] as const).filter((s) =>
    s === "tennis" ? profile?.tennis_level != null : profile?.padel_level != null,
  );
  const [sport, setSport] = useState<"tennis" | "padel">(initial?.sport ?? playable[0] ?? "padel");
  const [venueId, setVenueId] = useState<string | null>(initial?.venue.id ?? null);
  const [addingClub, setAddingClub] = useState(false);
  const [surface, setSurface] = useState<string | null>(initial?.surface ?? null);
  const [startsAt, setStartsAt] = useState(() => (initial ? new Date(initial.starts_at) : nextEvening()));
  const [minutes, setMinutes] = useState(initial?.minutes ?? 90);
  const myLevel = (sport === "padel" ? profile?.padel_level : profile?.tennis_level) ?? 3;
  const [levelMin, setLevelMin] = useState(initial?.level_min ?? Math.max(1, myLevel - 1));
  const [levelMax, setLevelMax] = useState(initial?.level_max ?? Math.min(5, myLevel + 1));
  const [spots, setSpots] = useState(initial?.spots ?? 4);
  const [price, setPrice] = useState(() => {
    if (!initial) return "";
    const e = initial.price_cents / 100;
    return Number.isInteger(e) ? String(e) : e.toFixed(2);
  });
  const [booked, setBooked] = useState<boolean | null>(initial ? initial.court_booked : null);
  const [title, setTitle] = useState(initial?.title ?? "");
  const [note, setNote] = useState(initial?.note ?? "");
  const [provides, setProvides] = useState<string[]>(initial?.provides ?? ["Balls"]);
  // The full picker, for a time that is not one of the usual hours.
  const [otherTime, setOtherTime] = useState(
    () => !!initial && !(HOURS.includes(new Date(initial.starts_at).getHours()) && new Date(initial.starts_at).getMinutes() === 0),
  );

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const clubs = useMemo(
    () =>
      (venues.data ?? []).filter((v) =>
        sport === "padel" ? v.surfaces.includes("padel") : v.surfaces.some((s) => s !== "padel"),
      ),
    [venues.data, sport],
  );
  const club = clubs.find((v) => v.id === venueId);
  const surfaces = club ? club.surfaces.filter((s) => (sport === "padel" ? s === "padel" : s !== "padel")) : [];
  const indoor = club ? defaultRoof(club, toMilanInput(startsAt)) : false;

  function chooseSport(next: "tennis" | "padel") {
    setSport(next);
    setVenueId(null);
    setSurface(null);
    if (next === "padel") setSpots(4);
  }

  function chooseClub(id: string) {
    setVenueId(id);
    const v = clubs.find((c) => c.id === id);
    const s = v?.surfaces.filter((x) => (sport === "padel" ? x === "padel" : x !== "padel")) ?? [];
    setSurface(s.length === 1 ? s[0]! : null);
    setErrors((e) => ({ ...e, venueId: "" }));
  }

  /** The club just added: read the list again, then choose it. */
  async function clubAdded(id: string, newSurface: string) {
    setAddingClub(false);
    await client.invalidateQueries({ queryKey: ["venues"] });
    setVenueId(id);
    setSurface(newSurface);
    setErrors((e) => ({ ...e, venueId: "", surface: "" }));
  }

  function chooseDay(day: Date) {
    const d = new Date(startsAt);
    d.setFullYear(day.getFullYear(), day.getMonth(), day.getDate());
    setStartsAt(d);
  }

  function chooseHour(h: number) {
    const d = new Date(startsAt);
    d.setHours(h, 0, 0, 0);
    setStartsAt(d);
    setOtherTime(false);
  }

  function chooseLevel(v: number) {
    // Tap once for the lowest level, again for the highest; a third tap starts over.
    if (levelMin !== levelMax || v < levelMin) {
      setLevelMin(v);
      setLevelMax(v);
    } else {
      setLevelMax(v);
    }
  }

  async function post() {
    setFormError(null);
    const found: Record<string, string> = {};
    if (!venueId) found.venueId = "Choose a club.";
    if (venueId && !surface) found.surface = "Choose the surface.";
    if (booked === null) found.courtBooked = "Say whether the court is booked.";
    if (!/^\d{1,3}([.,]\d{1,2})?$/.test(price.trim())) found.priceEuros = "What each player pays, like 10 or 12.50.";
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setPending(true);
    try {
      const body = {
        venueId,
        sport,
        surface,
        indoor: false,
        startsAt: toMilanInput(startsAt),
        minutes,
        levelMin,
        levelMax,
        spots,
        priceEuros: price.trim(),
        courtBooked: booked,
        title,
        note,
        provides,
      };
      let id: string;
      if (initial) {
        await api("PATCH", `/games/${initial.id}`, body);
        id = initial.id;
        await client.invalidateQueries({ queryKey: ["game", id] });
      } else {
        id = (await api<{ id: string }>("POST", "/games", body)).id;
      }
      await client.invalidateQueries({ queryKey: ["feed"] });
      await client.invalidateQueries({ queryKey: ["mine"] });
      if (initial) router.back();
      else router.replace({ pathname: "/games/[id]", params: { id } });
    } catch (e) {
      if (e instanceof ApiError) {
        setErrors(e.fields ?? {});
        setFormError(e.fields ? "Check the highlighted answers." : e.message);
      } else {
        setFormError("We could not reach Deuce. Check your connection.");
      }
      setPending(false);
    }
  }

  return (
    <Screen footer={<Button label={initial ? "Save the changes" : "Post this game"} onPress={post} pending={pending} />}>
      <Field
        label="Title"
        optional
        hint="Shown at the top of the game, and on the link when you share it, even to people without an account. Leave it empty and the game is called by its time and club."
        value={title}
        onChangeText={setTitle}
        placeholder="Relaxed doubles after class"
        autoCorrect={false}
        maxLength={60}
        error={errors.title}
      />

      <Section n={1} title="What are you playing?">
        <View style={styles.chips}>
          {/* The sport cannot change once posted: update_game() keeps it. */}
          {(initial ? [sport] : playable).map((s) => (
            <Chip
              key={s}
              label={s === "tennis" ? "Tennis" : "Padel"}
              selected={sport === s}
              onPress={() => !initial && chooseSport(s)}
            />
          ))}
        </View>
        {playable.length === 1 && !initial ? (
          <Text style={[text.small, { marginTop: 10 }]}>
            You have only set a {playable[0]} level.{" "}
            <Text style={text.link} onPress={() => router.push("/profile")}>
              Add the other on your profile
            </Text>{" "}
            if you want to host both.
          </Text>
        ) : null}
      </Section>

      <Section n={2} title="Where?" hint="Clubs with a court for this sport, nearest to campus first." error={errors.venueId}>
        <ClubPicker key={sport} clubs={clubs} value={venueId} onChange={chooseClub} />
        {club ? <ClubDetails venue={club} /> : null}
        {club ? (
          <>
            <Text style={[styles.subTitle, { marginTop: 16 }]}>Which surface did you book?</Text>
            <View style={styles.chips}>
              {surfaces.map((s) => (
                <Chip key={s} label={surfaceName[s] ?? s} selected={surface === s} onPress={() => setSurface(s)} />
              ))}
            </View>
            {surfaces.length === 1 ? (
              <Text style={[text.small, { marginTop: 8 }]}>
                The only surface {club.name} has for {sport}.
              </Text>
            ) : null}
            {/* Not a question since 00035: the database sets it from the club and the day. */}
            <View style={styles.roof}>
              {indoor ? <IndoorIcon size={16} color={colors.inkSoft} /> : <SunIcon size={16} color={colors.inkSoft} />}
              <Text style={[text.small, { flex: 1 }]}>
                <Text style={{ fontWeight: "600", color: colors.ink }}>{indoor ? "Indoor" : "Outdoor"}</Text>
                {club.covered_in_winter && club.has_outdoor
                  ? `, because ${club.name} domes its outdoor courts from October to April.`
                  : club.has_indoor && club.has_outdoor
                    ? ", from the club's details for that time of year."
                    : `, the only kind of court ${club.name} has.`}
              </Text>
            </View>
          </>
        ) : null}
        {errors.surface ? <FormError message={errors.surface} /> : null}
        <Text style={[text.small, { marginTop: 12 }]}>
          Not listed?{" "}
          <Text accessibilityRole="button" style={text.link} onPress={() => setAddingClub(true)}>
            Add the club
          </Text>
          .
        </Text>
        {addingClub ? <AddClub sport={sport} onClose={() => setAddingClub(false)} onAdded={clubAdded} /> : null}
      </Section>

      <Section n={3} title="When?" hint="Milan time." error={errors.startsAt}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.bleed} contentContainerStyle={styles.days}>
          {nextDays(14).map((d, i) => {
            const on = sameDay(d, startsAt);
            const label = i === 0 ? "Today" : weekday.format(d);
            return (
              <Pressable
                key={d.toDateString()}
                accessibilityRole="button"
                accessibilityState={{ selected: on }}
                accessibilityLabel={`${label} ${d.getDate()}`}
                onPress={() => chooseDay(d)}
                style={[styles.day, on && styles.dayOn]}
              >
                <Text style={[styles.dayName, on && { color: colors.onBandSoft }]}>{label}</Text>
                <Text style={[styles.dayNumber, on && { color: colors.court }]}>{d.getDate()}</Text>
              </Pressable>
            );
          })}
        </ScrollView>
        <View style={[styles.chips, { marginTop: 12 }]}>
          {HOURS.map((h) => (
            <Chip
              key={h}
              label={`${h}:00`}
              selected={!otherTime && startsAt.getHours() === h && startsAt.getMinutes() === 0}
              onPress={() => chooseHour(h)}
            />
          ))}
          <Chip label="Other" selected={otherTime} onPress={() => setOtherTime(true)} />
        </View>
        {otherTime ? (
          <DateTimePicker
            value={startsAt}
            mode="datetime"
            display="inline"
            minimumDate={new Date()}
            minuteInterval={15}
            accentColor={colors.courtText}
            onValueChange={(_e, d) => setStartsAt(d)}
          />
        ) : null}
        <Text style={styles.when}>
          {formatDay(startsAt.toISOString())} at {formatTime(startsAt.toISOString())}
        </Text>
        <Text style={[styles.subTitle, { marginTop: 16 }]}>How long?</Text>
        <View style={styles.chips}>
          {LENGTHS.map((m) => (
            <Chip key={m} label={m === 120 ? "2 hours" : `${m} min`} selected={minutes === m} onPress={() => setMinutes(m)} />
          ))}
        </View>
      </Section>

      <Section n={4} title="Who's it for?">
        {sport === "tennis" ? (
          <>
            <Text style={styles.subTitle}>How many players in total?</Text>
            <Text style={[text.small, { marginBottom: 10 }]}>Two for singles, four for doubles. Including you.</Text>
            <View style={[styles.chips, { marginBottom: 18 }]}>
              <Chip label="Singles, 2" selected={spots === 2} onPress={() => setSpots(2)} />
              <Chip label="Doubles, 4" selected={spots === 4} onPress={() => setSpots(4)} />
            </View>
          </>
        ) : null}
        <Text style={styles.subTitle}>Which levels?</Text>
        <Text style={[text.small, { marginBottom: 10 }]}>
          Deuce will not let anybody outside this range join, so a wide range fills faster and a narrow one plays better.
          Tap the lowest level, then the highest.
        </Text>
        <View style={styles.levelCard}>
          <View style={styles.levelBars}>
            {LEVELS.map((l) => {
              const on = l.value >= levelMin && l.value <= levelMax;
              return (
                <Pressable
                  key={l.value}
                  accessibilityRole="button"
                  accessibilityState={{ selected: on }}
                  accessibilityLabel={`${l.value} ${l.name}`}
                  onPress={() => chooseLevel(l.value)}
                  style={[styles.levelBar, { height: `${36 + l.value * 12.8}%` }, on && styles.levelBarOn]}
                >
                  <Text style={[styles.levelNumber, on && { color: colors.court }]}>{l.value}</Text>
                </Pressable>
              );
            })}
          </View>
          <View style={styles.levelSummary}>
            <Text style={styles.levelRange}>
              Level {levelMin}
              {levelMax !== levelMin ? ` to ${levelMax}` : ""}
            </Text>
            {myLevel >= levelMin && myLevel <= levelMax ? (
              <View style={styles.includes}>
                <Text style={styles.includesText}>Includes you</Text>
              </View>
            ) : null}
          </View>
          <Text style={text.small}>{formatLevels(levelMin, levelMax)} players can join.</Text>
        </View>
      </Section>

      <Section n={5} title="The details">
        <Field
          label="What does each player pay?"
          hint="In euros, paid at the club. Nothing is paid through Deuce and Deuce takes no cut."
          value={price}
          onChangeText={(v) => (setPrice(v), setErrors((e) => ({ ...e, priceEuros: "" })))}
          placeholder="10"
          keyboardType="decimal-pad"
          error={errors.priceEuros}
          testID="price"
        />

        <Text style={styles.subTitle}>Is the court booked?</Text>
        <Text style={[text.small, { marginBottom: 10 }]}>Players may be less likely to join if the court is not booked yet.</Text>
        <View style={styles.chips}>
          <Chip label="Yes, it's booked" selected={booked === true} onPress={() => (setBooked(true), setErrors((e) => ({ ...e, courtBooked: "" })))} />
          <Chip label="Not yet" selected={booked === false} onPress={() => (setBooked(false), setErrors((e) => ({ ...e, courtBooked: "" })))} />
        </View>
        {errors.courtBooked ? <FormError message={errors.courtBooked} /> : null}

        <Text style={[styles.subTitle, { marginTop: 20 }]}>What are you bringing?</Text>
        <View style={[styles.chips, { marginBottom: 20 }]}>
          {PROVIDES.map((p) => (
            <Chip
              key={p}
              label={p}
              selected={provides.includes(p)}
              onPress={() => setProvides((all) => (all.includes(p) ? all.filter((x) => x !== p) : [...all, p]))}
            />
          ))}
        </View>
      <Field
        label="Anything the others should know"
        optional
        value={note}
        onChangeText={setNote}
        placeholder="Tell players what they need to know before joining: how you'll split the payment, when you'll book the court if it isn't booked yet, the feel of the game and where to meet."
        multiline
        maxLength={400}
        style={styles.note}
        error={errors.note}
      />
      </Section>

      <Text style={styles.previewLabel}>How others will see it</Text>
      <View style={styles.preview} accessible accessibilityLabel="Preview of the game card">
        {/* As on the feed's card (game-card.tsx): the day, then the time, each
            on one line. The time used to break into "18:0" and "0". */}
        <View style={styles.previewTime}>
          <Text style={styles.previewSmall} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>
            {formatCardDay(startsAt.toISOString())}
          </Text>
          <Text style={styles.previewClock} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>
            {formatTime(startsAt.toISOString())}
          </Text>
          <Text style={styles.previewSmall}>{minutes} min</Text>
        </View>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={styles.previewTitle} numberOfLines={2}>
            {gameName({ sport, spots, title: title.trim() || null })}
          </Text>
          <Text style={styles.previewSmall} numberOfLines={1}>
            {club
              ? [club.name, surface ? `${(surfaceName[surface] ?? surface).toLowerCase()}, ${indoor ? "indoor" : "outdoor"}` : null, formatKm(kmFromCampus(club))]
                  .filter(Boolean)
                  .join(" · ")
              : "Choose a club"}
          </Text>
          <View style={styles.previewRow}>
            {booked !== null ? (
              <Text style={[styles.previewTag, booked && { backgroundColor: colors.court, color: colors.ink }]}>
                {booked ? "Court booked" : "Court not booked"}
              </Text>
            ) : null}
            {/^\d{1,3}([.,]\d{1,2})?$/.test(price.trim()) ? (
              <Text style={styles.previewPrice}>{formatPrice(Math.round(Number(price.trim().replace(",", ".")) * 100))}</Text>
            ) : (
              <Text style={[styles.previewSmall, { marginLeft: "auto" }]}>No price yet</Text>
            )}
          </View>
        </View>
      </View>
      <Text style={[text.small, { marginBottom: 12 }]}>
        {initial
          ? "Everybody in the game and on its waiting list is told what changed. Change things as early as you can: anybody who leaves less than three hours before the start has it on their record."
          : "You are in it automatically, and you are responsible for the court booking. You can cancel it, and everybody gets told."}
      </Text>
      <FormError message={formError} />
    </Screen>
  );
}

function Section({
  n,
  title,
  hint,
  error,
  children,
}: {
  n: number;
  title: string;
  hint?: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <View style={styles.section}>
      {/* Tapping a title puts the keyboard away, so a club or chip it was
          covering can be tapped next (the journeys rely on it). */}
      <Pressable accessible={false} onPress={Keyboard.dismiss} style={styles.sectionHead}>
        <View style={styles.number} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
          <Text style={styles.numberText}>{n}</Text>
        </View>
        <Text style={styles.sectionTitle}>{title}</Text>
      </Pressable>
      {hint ? <Text style={[text.small, { marginBottom: 10 }]}>{hint}</Text> : null}
      {children}
      {error ? <FormError message={error} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { marginBottom: 28 },
  sectionHead: { flexDirection: "row", alignItems: "center", gap: 10, marginBottom: 12 },
  number: { width: 26, height: 26, borderRadius: 13, backgroundColor: colors.band, alignItems: "center", justifyContent: "center" },
  numberText: { fontFamily: "display", fontSize: 13, fontWeight: "800", color: colors.court },
  sectionTitle: { fontFamily: "display", fontSize: 20, fontWeight: "800", letterSpacing: -0.6, color: colors.ink },
  subTitle: { fontSize: 15, fontWeight: "700", color: colors.ink, marginBottom: 8 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  roof: { flexDirection: "row", gap: 8, alignItems: "flex-start", marginTop: 12 },
  when: { fontSize: 15, fontWeight: "700", color: colors.courtText, marginTop: 12 },
  bleed: { marginHorizontal: -24 },
  days: { paddingHorizontal: 24, gap: 8 },
  day: {
    width: 52,
    height: 64,
    borderRadius: 18,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.rule,
    alignItems: "center",
    justifyContent: "center",
  },
  dayOn: { backgroundColor: colors.band, borderColor: colors.band },
  dayName: { fontSize: 11, fontWeight: "600", color: colors.inkFaint },
  dayNumber: { fontFamily: "display", fontSize: 20, fontWeight: "800", letterSpacing: -0.8, color: colors.ink },
  levelCard: { backgroundColor: colors.surface, borderRadius: 24, padding: 16, gap: 8 },
  levelBars: { flexDirection: "row", gap: 6, height: 96, alignItems: "flex-end" },
  levelBar: { flex: 1, borderRadius: 10, backgroundColor: colors.chip, alignItems: "center", justifyContent: "flex-end", paddingBottom: 8 },
  levelBarOn: { backgroundColor: colors.band },
  levelNumber: { fontFamily: "display", fontSize: 15, fontWeight: "800", color: colors.muted },
  levelSummary: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 4 },
  levelRange: { fontFamily: "display", fontSize: 18, fontWeight: "800", letterSpacing: -0.4, color: colors.ink },
  includes: { backgroundColor: colors.courtWash, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 },
  includesText: { fontSize: 12, fontWeight: "700", color: colors.courtText },
  previewLabel: { fontSize: 12, fontWeight: "700", letterSpacing: 0.6, textTransform: "uppercase", color: colors.inkFaint, marginBottom: 10 },
  preview: { flexDirection: "row", gap: 14, backgroundColor: colors.band, borderRadius: 24, padding: 16, marginBottom: 18 },
  previewTime: { width: 86, paddingRight: 10, gap: 2, borderRightWidth: 1, borderRightColor: colors.bandLine },
  previewClock: { fontFamily: "display", fontSize: 26, fontWeight: "800", letterSpacing: -1.2, color: colors.court },
  previewSmall: { fontSize: 13, fontWeight: "500", color: colors.onBandSoft, marginTop: 3 },
  previewTitle: { fontFamily: "display", fontSize: 17, fontWeight: "800", letterSpacing: -0.3, color: colors.onBand },
  previewRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 12, gap: 8 },
  previewTag: {
    fontSize: 12,
    fontWeight: "700",
    color: colors.onBandSoft,
    backgroundColor: colors.bandRaised,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
    overflow: "hidden",
  },
  previewPrice: { fontFamily: "display", fontSize: 16, fontWeight: "800", color: colors.onBand, marginLeft: "auto" },
  // Room for the five lines of the placeholder, with air above and below.
  note: { minHeight: 150, paddingTop: 14, paddingBottom: 14, fontSize: 16, lineHeight: 23, textAlignVertical: "top" },
});
