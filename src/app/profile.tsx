import { useQuery } from "@tanstack/react-query";
import { router } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";

import { Text } from "@/components/text";
import { Screen } from "@/components/screen";
import { Button, Chip, Field, FormError , text } from "@/components/ui";
import { LEVELS, SPORTS, type SportId } from "@/constants/levels";
import { colors } from "@/constants/theme";
import { api, ApiError } from "@/lib/api";
import { useSession } from "@/lib/session";
import { supabase } from "@/lib/supabase";

/** EDITING THE PROFILE, through /api/mobile/profile with the website's schema. */
const COMMON_LANGUAGES = ["Italian", "English", "Spanish", "French", "German", "Portuguese", "Chinese", "Arabic"];

export default function EditProfile() {
  const { profile, refresh } = useSession();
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
  return <ProfileForm initial={current.data} onSaved={refresh} />;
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
function ProfileForm({ initial, onSaved }: { initial: Initial; onSaved: () => Promise<void> }) {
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
      <Field label="First name" value={firstName} onChangeText={setFirstName} error={errors.firstName} />
      <Field label="Surname" hint="In full, as on your student card." value={lastName} onChangeText={setLastName} error={errors.lastName} />
      <Text style={styles.title}>What do you play, and how well?</Text>
      <Text style={[text.small, { marginBottom: 14 }]}>
        A level for each sport you play, because almost nobody is the same standard at both. This is what decides which games
        you can join. Changing it does not affect games you are already in.
      </Text>
      {SPORTS.map((sport) => (
        <View key={sport.id} style={styles.section}>
          <Text style={styles.title}>{sport.label}</Text>
          <View style={styles.chips}>
            <Chip label="You do not play this" selected={levels[sport.id] === null} onPress={() => setLevels((l) => ({ ...l, [sport.id]: null }))} />
            {LEVELS.map((l) => (
              <Chip key={l.value} label={`${l.value} ${l.name}`} selected={levels[sport.id] === l.value} onPress={() => setLevels((all) => ({ ...all, [sport.id]: l.value }))} />
            ))}
          </View>
        </View>
      ))}
      {errors.tennisLevel || errors.padelLevel ? <FormError message={errors.tennisLevel || errors.padelLevel} /> : null}
      <View style={styles.section}>
        <Text style={styles.title}>Languages</Text>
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
  section: { marginBottom: 20 },
  title: { fontSize: 16, fontWeight: "700", color: colors.ink, marginBottom: 10 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
});
