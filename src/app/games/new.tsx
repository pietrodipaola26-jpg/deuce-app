import DateTimePicker from "@react-native-community/datetimepicker";
import { router, Stack, useLocalSearchParams } from "expo-router";
import { useMemo, useState } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import { useQueryClient } from "@tanstack/react-query";

import { Text } from "@/components/text";
import { AddClub } from "@/components/add-club";
import { ClubDetails, ClubPicker } from "@/components/club-picker";
import { IndoorIcon, SunIcon } from "@/components/icons";
import { Screen } from "@/components/screen";
import { Chip, Field, FormError, Button, text } from "@/components/ui";
import { LEVELS } from "@/constants/levels";
import { colors } from "@/constants/theme";
import { api, ApiError } from "@/lib/api";
import { formatDay, formatTime, surfaceName, toMilanInput } from "@/lib/format";
import { useGame, type Game } from "@/lib/games";
import { useSession } from "@/lib/session";
import { defaultRoof } from "@/lib/venue-facts";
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
      <Stack.Screen options={{ title: edit ? "Edit the game" : "Post a game" }} />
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
        maxLength={60}
        error={errors.title}
      />

      <Section title="What are you playing?">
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

      <Section title="Which club?" hint="Clubs with a court for this sport, nearest to campus first." error={errors.venueId}>
        <ClubPicker key={sport} clubs={clubs} value={venueId} onChange={chooseClub} />
        {club ? <ClubDetails venue={club} /> : null}
        {club ? (
          <>
            <Text style={[styles.sectionTitle, { marginTop: 16 }]}>Which surface did you book?</Text>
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

      <Section title="When?" hint="Milan time." error={errors.startsAt}>
        <Text style={styles.when}>
          {formatDay(startsAt.toISOString())} at {formatTime(startsAt.toISOString())}
        </Text>
        <DateTimePicker
          value={startsAt}
          mode="datetime"
          display="inline"
          minimumDate={new Date()}
          minuteInterval={15}
          accentColor={colors.courtText}
          onValueChange={(_e, d) => setStartsAt(d)}
        />
        <Text style={[styles.sectionTitle, { marginTop: 16 }]}>How long?</Text>
        <View style={styles.chips}>
          {LENGTHS.map((m) => (
            <Chip key={m} label={`${m} min`} selected={minutes === m} onPress={() => setMinutes(m)} />
          ))}
        </View>
      </Section>

      <Section title="Who is this game for?" hint="Deuce will not let anybody outside this range join, so a wide range fills faster and a narrow one plays better. Tap the lowest level, then the highest.">
        <View style={styles.chips}>
          {LEVELS.map((l) => (
            <Chip
              key={l.value}
              label={`${l.value} ${l.name}`}
              selected={l.value >= levelMin && l.value <= levelMax}
              onPress={() => chooseLevel(l.value)}
            />
          ))}
        </View>
      </Section>

      {sport === "tennis" ? (
        <Section title="How many players in total?" hint="Two for singles, four for doubles. Including you.">
          <View style={styles.chips}>
            <Chip label="Singles, 2" selected={spots === 2} onPress={() => setSpots(2)} />
            <Chip label="Doubles, 4" selected={spots === 4} onPress={() => setSpots(4)} />
          </View>
        </Section>
      ) : null}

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

      <Section title="Is the court booked?" error={errors.courtBooked} hint="Players may be less likely to join if the court is not booked yet.">
        <View style={styles.chips}>
          <Chip label="Yes, it's booked" selected={booked === true} onPress={() => (setBooked(true), setErrors((e) => ({ ...e, courtBooked: "" })))} />
          <Chip label="Not yet" selected={booked === false} onPress={() => (setBooked(false), setErrors((e) => ({ ...e, courtBooked: "" })))} />
        </View>
      </Section>

      <Section title="What are you bringing?">
        <View style={styles.chips}>
          {PROVIDES.map((p) => (
            <Chip
              key={p}
              label={p}
              selected={provides.includes(p)}
              onPress={() => setProvides((all) => (all.includes(p) ? all.filter((x) => x !== p) : [...all, p]))}
            />
          ))}
        </View>
      </Section>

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
      <Text style={[text.small, { marginBottom: 12 }]}>
        {initial
          ? "Everybody in the game and on its waiting list is told what changed. Change things as early as you can: anybody who leaves less than three hours before the start has it on their record."
          : "You are in it automatically, and you are responsible for the court booking. You can cancel it, and everybody gets told."}
      </Text>
      <FormError message={formError} />
    </Screen>
  );
}

function Section({ title, hint, error, children }: { title: string; hint?: string; error?: string; children: React.ReactNode }) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {hint ? <Text style={[text.small, { marginBottom: 10 }]}>{hint}</Text> : null}
      {children}
      {error ? <FormError message={error} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { marginBottom: 24 },
  sectionTitle: { fontSize: 16, fontWeight: "700", color: colors.ink, marginBottom: 10 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  roof: { flexDirection: "row", gap: 8, alignItems: "flex-start", marginTop: 12 },
  when: { fontSize: 17, fontWeight: "600", color: colors.courtText, marginBottom: 4 },
  // Room for the five lines of the placeholder, with air above and below.
  note: { minHeight: 150, paddingTop: 14, paddingBottom: 14, fontSize: 16, lineHeight: 23, textAlignVertical: "top" },
});
