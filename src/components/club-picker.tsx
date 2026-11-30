import { useMemo, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { PinIcon } from "@/components/icons";
import { Text, TextInput } from "@/components/text";
import { text } from "@/components/ui";
import { colors } from "@/constants/theme";
import { surfaceName } from "@/lib/format";
import { formatKm, kmFromCampus, NEAR_KM, roofSummary } from "@/lib/venue-facts";
import type { Venue } from "@/lib/venues";

/**
 * CHOOSING A CLUB, the website's VenuePicker (components/game/venue-picker.tsx):
 * a search box, then the clubs for the sport nearest to campus first, in two
 * groups, each with its distance, the time by car, its area, and whether a
 * moderator has confirmed it. Once one is chosen the list folds away to it,
 * as the website's closed combobox shows its choice.
 */
export function ClubPicker({
  clubs,
  value,
  onChange,
}: {
  /** Already filtered to the sport and sorted nearest first (useVenues). */
  clubs: Venue[];
  value: string | null;
  onChange: (id: string) => void;
}) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(!value);
  const chosen = clubs.find((v) => v.id === value);

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return clubs.filter((v) => `${v.name} ${v.area} ${v.address ?? ""}`.toLowerCase().includes(q));
  }, [clubs, query]);
  const near = shown.filter((v) => (kmFromCampus(v) ?? Infinity) < NEAR_KM);
  const far = shown.filter((v) => (kmFromCampus(v) ?? Infinity) >= NEAR_KM);

  if (chosen && !open) {
    return (
      <View style={styles.chosen}>
        <ClubRow venue={chosen} selected onPress={() => setOpen(true)} />
        <Text accessibilityRole="button" style={[text.link, styles.change]} onPress={() => setOpen(true)}>
          Choose another club
        </Text>
      </View>
    );
  }

  const choose = (id: string) => {
    onChange(id);
    setQuery("");
    setOpen(false);
  };

  return (
    <View>
      <TextInput
        accessibilityLabel="Search clubs"
        value={query}
        onChangeText={setQuery}
        placeholder="Search by club or area"
        placeholderTextColor={colors.inkFaint}
        autoCorrect={false}
        style={styles.search}
      />
      {shown.length === 0 ? (
        <Text style={[text.small, { marginTop: 10 }]}>No club matches “{query.trim()}”.</Text>
      ) : null}
      {near.length > 0 ? <Text style={styles.group}>Within {NEAR_KM} km of campus</Text> : null}
      <View style={styles.list}>
        {near.map((v) => (
          <ClubRow key={v.id} venue={v} selected={v.id === value} onPress={() => choose(v.id)} />
        ))}
      </View>
      {far.length > 0 ? <Text style={styles.group}>Further out</Text> : null}
      <View style={styles.list}>
        {far.map((v) => (
          <ClubRow key={v.id} venue={v} selected={v.id === value} onPress={() => choose(v.id)} />
        ))}
      </View>
    </View>
  );
}

function ClubRow({ venue: v, selected, onPress }: { venue: Venue; selected: boolean; onPress: () => void }) {
  const km = formatKm(kmFromCampus(v));
  const line = [km, v.drive_minutes ? `${v.drive_minutes} min by car` : null, v.area].filter(Boolean).join(" · ");
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      accessibilityLabel={`${v.name}, ${line}${v.is_verified ? "" : ", not yet confirmed"}`}
      onPress={onPress}
      style={[styles.row, selected && styles.rowOn]}
    >
      <View style={{ flex: 1 }}>
        <Text style={styles.name}>{v.name}</Text>
        <Text style={text.small}>
          {line}
          {v.is_verified ? null : <Text style={{ color: colors.warn }}> · not yet confirmed</Text>}
        </Text>
      </View>
      {selected ? <Text style={styles.tick}>✓</Text> : null}
    </Pressable>
  );
}

/** What the host needs to know about the club before posting there, as the website's form shows it. */
export function ClubDetails({ venue: v }: { venue: Venue }) {
  const km = formatKm(kmFromCampus(v));
  return (
    <View style={styles.details}>
      <View style={styles.where}>
        <PinIcon size={15} color={colors.inkFaint} />
        <Text style={[text.body, { flex: 1 }]}>
          {v.address ?? v.area}
          {v.city ? `\n${v.city}${v.country ? `, ${v.country}` : ""}` : ""}
        </Text>
      </View>
      {km || v.drive_minutes ? (
        <View style={styles.facts}>
          {km ? (
            <View style={{ flex: 1 }}>
              <Text style={text.small}>From Bocconi&apos;s campus</Text>
              <Text style={styles.factValue}>{km}</Text>
            </View>
          ) : null}
          {v.drive_minutes ? (
            <View style={{ flex: 1 }}>
              <Text style={text.small}>By car from campus</Text>
              <Text style={styles.factValue}>
                {v.drive_minutes} min <Text style={text.small}>without traffic</Text>
              </Text>
            </View>
          ) : null}
        </View>
      ) : null}
      <Text style={text.body}>
        {v.area}. Has {roofSummary(v)}
        {v.surfaces.length ? `, on ${v.surfaces.map((x) => (surfaceName[x] ?? x).toLowerCase()).join(", ")}` : ""}.
      </Text>
      {v.facilities.length ? (
        <View style={styles.facilities}>
          {v.facilities.map((f) => (
            <Text key={f} style={styles.facility}>
              {f}
            </Text>
          ))}
        </View>
      ) : (
        // Empty means the club publishes nothing, never that we guessed.
        <Text style={text.small}>This club does not publish a list of what else is on site.</Text>
      )}
      {!v.is_verified ? (
        <Text style={styles.warn}>Added by a player and not yet confirmed by a moderator. Check it exists before you post.</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  search: {
    borderWidth: 1,
    borderColor: colors.edge,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
    color: colors.ink,
    backgroundColor: colors.surface,
  },
  group: { fontSize: 12, fontWeight: "700", letterSpacing: 0.5, textTransform: "uppercase", color: colors.inkFaint, marginTop: 16, marginBottom: 8 },
  list: { gap: 8 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderWidth: 1,
    borderColor: "#e3e9e4",
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 10,
    backgroundColor: colors.surface,
  },
  rowOn: { borderColor: colors.courtText, backgroundColor: colors.courtWash },
  name: { fontSize: 16, fontWeight: "600", color: colors.ink },
  tick: { fontSize: 18, fontWeight: "700", color: colors.courtText },
  chosen: { gap: 8 },
  change: { alignSelf: "flex-start", marginTop: 2 },
  details: { marginTop: 12, gap: 10, padding: 14, borderRadius: 14, backgroundColor: colors.surface, borderWidth: 1, borderColor: "#e3e9e4" },
  where: { flexDirection: "row", gap: 8, alignItems: "flex-start" },
  facts: { flexDirection: "row", gap: 12 },
  factValue: { fontSize: 17, fontWeight: "600", color: colors.ink, marginTop: 2 },
  facilities: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  facility: { fontSize: 13, color: colors.inkSoft, backgroundColor: colors.paper, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4, overflow: "hidden" },
  warn: { fontSize: 13, lineHeight: 18, color: colors.warn, backgroundColor: colors.warnWash, borderRadius: 10, padding: 10, overflow: "hidden" },
});
