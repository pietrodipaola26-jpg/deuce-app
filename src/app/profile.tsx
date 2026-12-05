import { useQuery, useQueryClient } from "@tanstack/react-query";
import { router } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, View } from "react-native";

import { Avatar } from "@/components/avatar";
import { StatusChip } from "@/components/status-chip";
import { Text } from "@/components/text";
import { Screen } from "@/components/screen";
import { Button, Chip, Field, FormError, text } from "@/components/ui";
import { LEVELS, SPORTS, type SportId } from "@/constants/levels";
import { colors, lift } from "@/constants/theme";
import { api, ApiError } from "@/lib/api";
import { useSession } from "@/lib/session";
import { supabase } from "@/lib/supabase";

/** EDITING THE PROFILE, through /api/mobile/profile with the website's schema. */
const COMMON_LANGUAGES = ["Italian", "English", "Spanish", "French", "German", "Portuguese", "Chinese", "Arabic"];

export default function EditProfile() {
  const { profile, refresh } = useSession();
  const client = useQueryClient();
  const current = useQuery({
    queryKey: ["me-profile", profile?.id],
    enabled: !!profile?.id,
    queryFn: async () => {
      const { data } = await supabase
        .from("profiles")
        .select("first_name, last_name, tennis_level, padel_level, languages, programme, study_year, bio")
        .eq("id", profile!.id)
        .single();
      return data;
    },
  });

  if (current.isPending) return <ActivityIndicator style={{ marginTop: 60 }} color={colors.inkFaint} />;
  if (!current.data) return null;
  return (
    <ProfileForm
      initial={current.data}
      tint={profile?.tint ?? 0}
      onSaved={async () => {
        await refresh();
        // Me and the player page read the profile through these.
        await Promise.all([
          client.invalidateQueries({ queryKey: ["player", profile?.id] }),
          client.invalidateQueries({ queryKey: ["me-profile", profile?.id] }),
        ]);
      }}
    />
  );
}

type Initial = {
  first_name: string | null;
  last_name: string | null;
  tennis_level: number | null;
  padel_level: number | null;
  languages: string[];
  programme: string | null;
  study_year: string | null;
  bio: string | null;
};

/** The form starts from the saved profile, so nothing is copied into state after loading. */
function ProfileForm({ initial, tint, onSaved }: { initial: Initial; tint: number; onSaved: () => Promise<void> }) {
  const [firstName, setFirstName] = useState(initial.first_name ?? "");
  const [lastName, setLastName] = useState(initial.last_name ?? "");
  const [levels, setLevels] = useState<Record<SportId, number | null>>({ tennis: initial.tennis_level, padel: initial.padel_level });
  const [languages, setLanguages] = useState<string[]>(initial.languages ?? []);
  const [programme, setProgramme] = useState(initial.programme ?? "");
  const [studyYear, setStudyYear] = useState(initial.study_year ?? "");
  const [bio, setBio] = useState(initial.bio ?? "");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function save() {
    setErrors({});
    setFormError(null);
    setPending(true);
    try {
      await api("PATCH", "/profile", {
        firstName,
        lastName,
        tennisLevel: levels.tennis,
        padelLevel: levels.padel,
        languages,
        programme,
        studyYear,
        bio,
      });
      await onSaved();
      router.back();
    } catch (e) {
      if (e instanceof ApiError && e.fields) setErrors(e.fields);
      setFormError(e instanceof ApiError ? (e.fields ? "Check the highlighted answers." : e.message) : "We could not reach Deuce.");
      setPending(false);
    }
  }

  return (
    <Screen footer={<Button label="Save your profile" onPress={save} pending={pending} />}>
      <View style={styles.who}>
        <Avatar person={{ first_name: firstName || null, last_name: lastName || null, tint }} size={84} />
        <Text style={[text.small, { flex: 1 }]}>
          Players see your initials and your name on games. Your email stays private.
        </Text>
      </View>

      <View style={styles.names}>
        <View style={{ flex: 1 }}>
          <Field label="First name" value={firstName} onChangeText={setFirstName} error={errors.firstName} />
        </View>
        <View style={{ flex: 1 }}>
          <Field label="Surname" value={lastName} onChangeText={setLastName} error={errors.lastName} />
        </View>
      </View>
      <Text style={[text.small, { marginTop: -10, marginBottom: 18 }]}>Your surname in full, as on your student card.</Text>

      <Text style={styles.title}>What do you play, and how well?</Text>
      <Text style={[text.small, { marginBottom: 14 }]}>
        A level for each sport you play, because almost nobody is the same standard at both. This is what decides which games
        you can join. Changing it does not affect games you are already in.
      </Text>
      {SPORTS.map((sport) => {
        const value = levels[sport.id];
        const chosen = LEVELS.find((l) => l.value === value);
        const set = (v: number | null) => setLevels((all) => ({ ...all, [sport.id]: v }));
        return (
          <View key={sport.id} style={styles.card}>
            <View style={styles.cardHead}>
              <Text style={styles.sport}>{sport.label}</Text>
              <StatusChip label={chosen ? chosen.name : "Not played"} tone={chosen ? "live" : "plain"} />
            </View>
            <View style={styles.levels}>
              {LEVELS.map((l) => {
                const on = value === l.value;
                return (
                  <Pressable
                    key={l.value}
                    accessibilityRole="button"
                    accessibilityLabel={`${sport.label} ${l.value} ${l.name}`}
                    accessibilityState={{ selected: on }}
                    onPress={() => set(l.value)}
                    style={[styles.level, on && styles.levelOn]}
                  >
                    <Text style={[styles.levelText, on && { color: colors.court }]}>{l.value}</Text>
                  </Pressable>
                );
              })}
            </View>
            <Text style={[text.small, { marginTop: 10 }]}>
              {chosen ? chosen.tell : `Pick a level if you play ${sport.label.toLowerCase()}.`}
            </Text>
            <View style={{ flexDirection: "row", marginTop: 10 }}>
              <Chip label="You do not play this" selected={value === null} onPress={() => set(null)} />
            </View>
          </View>
        );
      })}
      {errors.tennisLevel || errors.padelLevel ? <FormError message={errors.tennisLevel || errors.padelLevel} /> : null}

      <View style={styles.section}>
        <Text style={styles.title}>Languages you play in</Text>
        <View style={styles.chips}>
          {COMMON_LANGUAGES.map((l) => (
            <Chip
              key={l}
              label={l}
              selected={languages.includes(l)}
              onPress={() => setLanguages((all) => (all.includes(l) ? all.filter((x) => x !== l) : [...all, l].slice(0, 6)))}
            />
          ))}
        </View>
      </View>
      <Field label="Programme" optional value={programme} onChangeText={setProgramme} placeholder="MSc Finance" />
      <Field label="Year" optional value={studyYear} onChangeText={setStudyYear} placeholder="2nd year" />
      <Field
        label="Anything you want people to know"
        optional
        value={bio}
        onChangeText={setBio}
        multiline
        maxLength={280}
        style={{ minHeight: 96, paddingTop: 14, textAlignVertical: "top" }}
      />
      <FormError message={formError} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  who: { flexDirection: "row", alignItems: "center", gap: 16, marginBottom: 22 },
  names: { flexDirection: "row", gap: 10 },
  section: { marginTop: 10, marginBottom: 20 },
  title: { fontSize: 16, fontWeight: "700", color: colors.ink, marginBottom: 10 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  card: { backgroundColor: colors.surface, borderRadius: 22, padding: 16, marginBottom: 10, ...lift },
  cardHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  sport: { fontFamily: "display", fontSize: 18, fontWeight: "800", letterSpacing: -0.5, color: colors.ink },
  levels: { flexDirection: "row", gap: 6, marginTop: 12 },
  level: {
    flex: 1,
    height: 44,
    borderRadius: 14,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.rule,
    alignItems: "center",
    justifyContent: "center",
  },
  levelOn: { backgroundColor: colors.band, borderColor: colors.band },
  levelText: { fontFamily: "display", fontSize: 17, fontWeight: "800", color: colors.inkFaint },
});
