import DateTimePicker from "@react-native-community/datetimepicker";
import { useMemo } from "react";
import { StyleSheet, View } from "react-native";

import { Text } from "@/components/text";
import { Chip, Field, FormError, text } from "@/components/ui";
import { LEVELS } from "@/constants/levels";
import { colors } from "@/constants/theme";
import { formatDay, formatTime, surfaceName, toMilanInput } from "@/lib/format";
import type { Game } from "@/lib/games";
import type { Venue } from "@/lib/venues";

/**
 * ONE GAME OF AN EVENT (00047), the website's GameFields (Deuce-repo/src/
 * components/events/game-fields.tsx) on a phone: the same fields a player's game
 * has, held in the event form rather than posted on their own. The sport
 * decides the clubs and the places, the club decides its surfaces. Indoor is
 * set by the database from the club and the day (00035).
 *
 * LOCKED once a player has joined: only the time, the club, whether the court
 * is booked, the note and what is provided can change, which is what
 * update_event_game() allows.
 */
export type EventGameDraft = {
  venueId: string;
  sport: "tennis" | "padel";
  surface: string;
  start: Date;
  minutes: number;
  levelMin: number;
  levelMax: number;
  spots: number;
  priceEuros: string;
  courtBooked: boolean;
  note: string;
  provides: string[];
};

export const PROVIDES = ["Balls", "A spare racquet", "Two spare racquets", "Water", "Bibs"];
const LENGTHS = [30, 45, 60, 75, 90, 120, 150, 180];

export function blankGame(start?: Date): EventGameDraft {
  const d = start ? new Date(start) : new Date();
  if (!start) {
    d.setDate(d.getDate() + 1);
    d.setHours(18, 0, 0, 0);
  }
  return {
    venueId: "",
    sport: "tennis",
    surface: "",
    start: d,
    minutes: 60,
    levelMin: 1,
    levelMax: 5,
    spots: 2,
    priceEuros: "",
    courtBooked: true,
    note: "",
    provides: ["Balls"],
  };
}

/** A stored game, as the form holds it. */
export function gameToDraft(g: Game): EventGameDraft {
  const euros = g.price_cents / 100;
  return {
    venueId: g.venue.id,
    sport: g.sport,
    surface: g.surface,
    start: new Date(g.starts_at),
    minutes: g.minutes,
    levelMin: g.level_min,
    levelMax: g.level_max,
    spots: g.spots,
    priceEuros: Number.isInteger(euros) ? String(euros) : euros.toFixed(2),
    courtBooked: g.court_booked,
    note: g.note ?? "",
    provides: g.provides,
  };
}

/** The draft as /api/mobile takes it (an event game, API.md). */
export function draftToBody(g: EventGameDraft) {
  return {
    venueId: g.venueId,
    sport: g.sport,
    surface: g.surface,
    indoor: false,
    startsAt: toMilanInput(g.start),
    minutes: g.minutes,
    levelMin: g.levelMin,
    levelMax: g.levelMax,
    spots: g.spots,
    priceEuros: g.priceEuros.trim(),
    courtBooked: g.courtBooked,
    note: g.note.trim(),
    provides: g.provides,
  };
}

/** What is still missing, in the website's words, or null. */
export function draftProblem(g: EventGameDraft): string | null {
  if (!g.venueId) return "choose a club.";
  if (!g.surface) return "choose the surface.";
  if (!/^\d{1,3}([.,]\d{1,2})?$/.test(g.priceEuros.trim())) return "write the price in euros, like 8 or 7.50.";
  if (g.start.getTime() < Date.now()) return "that time has already passed.";
  return null;
}

export function draftSummary(g: EventGameDraft, venues: Venue[]): string {
  const club = venues.find((v) => v.id === g.venueId)?.name ?? "No club yet";
  return `${g.sport === "tennis" ? "Tennis" : "Padel"} · ${formatDay(g.start.toISOString())} ${formatTime(g.start.toISOString())} · ${club}`;
}

export function EventGameFields({
  value: g,
  onChange,
  venues,
  locked = false,
}: {
  value: EventGameDraft;
  onChange: (next: EventGameDraft) => void;
  venues: Venue[];
  locked?: boolean;
}) {
  const set = (patch: Partial<EventGameDraft>) => onChange({ ...g, ...patch });

  const clubs = useMemo(
    () => venues.filter((v) => (g.sport === "padel" ? v.surfaces.includes("padel") : v.surfaces.some((s) => s !== "padel"))),
    [venues, g.sport],
  );
  const club = clubs.find((v) => v.id === g.venueId);
  const surfaces = club ? club.surfaces.filter((s) => (g.sport === "padel" ? s === "padel" : s !== "padel")) : [];

  function chooseSport(sport: "tennis" | "padel") {
    set({ sport, venueId: "", surface: "", spots: sport === "padel" ? 4 : g.spots });
  }

  function chooseClub(id: string) {
    const v = clubs.find((c) => c.id === id);
    const s = v?.surfaces.filter((x) => (g.sport === "padel" ? x === "padel" : x !== "padel")) ?? [];
    // Locked, the surface stays: update_event_game() keeps it.
    set({ venueId: id, surface: locked ? g.surface : s.length === 1 ? s[0]! : "" });
  }

  function chooseLevel(v: number) {
    if (g.levelMin !== g.levelMax || v < g.levelMin) set({ levelMin: v, levelMax: v });
    else set({ levelMax: v });
  }

  return (
    <View>
      {locked ? (
        <Text style={[text.small, { marginBottom: 16 }]}>
          A player has joined, so the sport, surface, level, places and price are fixed. You can still change the time,
          the club, the booking, the note and what you provide.
        </Text>
      ) : (
        <Section title="Sport">
          <View style={styles.chips}>
            <Chip label="Tennis" selected={g.sport === "tennis"} onPress={() => chooseSport("tennis")} />
            <Chip label="Padel" selected={g.sport === "padel"} onPress={() => chooseSport("padel")} />
          </View>
        </Section>
      )}

      <Section title="Club">
        <View style={styles.chips}>
          {clubs.map((v) => (
            <Chip key={v.id} label={v.name} selected={g.venueId === v.id} onPress={() => chooseClub(v.id)} />
          ))}
        </View>
        {!locked && surfaces.length > 1 ? (
          <>
            <Text style={[styles.sectionTitle, { marginTop: 14 }]}>Surface</Text>
            <View style={styles.chips}>
              {surfaces.map((s) => (
                <Chip key={s} label={surfaceName[s] ?? s} selected={g.surface === s} onPress={() => set({ surface: s })} />
              ))}
            </View>
          </>
        ) : null}
      </Section>

      <Section title="When?" hint="Milan time.">
        <Text style={styles.when}>
          {formatDay(g.start.toISOString())} at {formatTime(g.start.toISOString())}
        </Text>
        <DateTimePicker
          value={g.start}
          mode="datetime"
          display="inline"
          minimumDate={new Date()}
          minuteInterval={15}
          accentColor={colors.courtText}
          onValueChange={(_e, d) => set({ start: d })}
        />
        {!locked ? (
          <>
            <Text style={[styles.sectionTitle, { marginTop: 14 }]}>How long?</Text>
            <View style={styles.chips}>
              {LENGTHS.map((m) => (
                <Chip key={m} label={`${m} min`} selected={g.minutes === m} onPress={() => set({ minutes: m })} />
              ))}
            </View>
          </>
        ) : null}
      </Section>

      {!locked ? (
        <>
          <Section title="Levels" hint="Tap the lowest level, then the highest.">
            <View style={styles.chips}>
              {LEVELS.map((l) => (
                <Chip
                  key={l.value}
                  label={`${l.value} ${l.name}`}
                  selected={l.value >= g.levelMin && l.value <= g.levelMax}
                  onPress={() => chooseLevel(l.value)}
                />
              ))}
            </View>
          </Section>
          {g.sport === "tennis" ? (
            <Section title="Players in total">
              <View style={styles.chips}>
                <Chip label="Singles, 2" selected={g.spots === 2} onPress={() => set({ spots: 2 })} />
                <Chip label="Doubles, 4" selected={g.spots === 4} onPress={() => set({ spots: 4 })} />
              </View>
            </Section>
          ) : null}
          <Field
            label="What does each player pay?"
            hint="In euros, paid at the club or to you. Nothing is paid through Deuce."
            value={g.priceEuros}
            onChangeText={(v) => set({ priceEuros: v })}
            placeholder="8"
            keyboardType="decimal-pad"
          />
        </>
      ) : null}

      <Section title="Is the court booked?">
        <View style={styles.chips}>
          <Chip label="Yes, it's booked" selected={g.courtBooked} onPress={() => set({ courtBooked: true })} />
          <Chip label="Not yet" selected={!g.courtBooked} onPress={() => set({ courtBooked: false })} />
        </View>
      </Section>

      <Section title="What do you provide?">
        <View style={styles.chips}>
          {PROVIDES.map((p) => (
            <Chip
              key={p}
              label={p}
              selected={g.provides.includes(p)}
              onPress={() => set({ provides: g.provides.includes(p) ? g.provides.filter((x) => x !== p) : [...g.provides, p] })}
            />
          ))}
        </View>
      </Section>

      <Field
        label="Note"
        optional
        value={g.note}
        onChangeText={(v) => set({ note: v })}
        placeholder="Where to meet, how payment works."
        multiline
        maxLength={400}
        style={{ minHeight: 80, paddingTop: 14, textAlignVertical: "top" }}
      />
    </View>
  );
}

export function Section({ title, hint, error, children }: { title: string; hint?: string; error?: string; children: React.ReactNode }) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {hint ? <Text style={[text.small, { marginBottom: 10 }]}>{hint}</Text> : null}
      {children}
      {error ? <FormError message={error} /> : null}
    </View>
  );
}

export const styles = StyleSheet.create({
  section: { marginBottom: 22 },
  sectionTitle: { fontSize: 16, fontWeight: "700", color: colors.ink, marginBottom: 10 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  when: { fontSize: 17, fontWeight: "600", color: colors.courtText, marginBottom: 4 },
});
