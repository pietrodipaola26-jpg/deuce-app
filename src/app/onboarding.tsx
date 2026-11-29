import * as WebBrowser from "expo-web-browser";
import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";

import { Screen } from "@/components/screen";
import { Button, Check, Chip, Field, FormError, Heading, text } from "@/components/ui";
import { LEVELS, SPORTS, type SportId } from "@/constants/levels";
import { colors } from "@/constants/theme";
import { api, ApiError } from "@/lib/api";
import { env } from "@/lib/env";
import { useSession } from "@/lib/session";

/**
 * ONBOARDING, in the website's three steps: your name, your game, the rules.
 *
 * Nothing is saved until the last step, in one call to /api/mobile/onboarding,
 * so no half-made profile ever exists. The server checks everything again with
 * the website's own schema; the checks here only save a round trip.
 */
const COMMON_LANGUAGES = ["Italian", "English", "Spanish", "French", "German", "Portuguese", "Chinese", "Arabic"];

/** The same shape the database checks: letters in any script, joined by a space, apostrophe or hyphen. */
const SURNAME = /^\p{L}+(\.?[ '’-]\p{L}+)*\.?$/u;

type Step = 1 | 2 | 3;

export default function Onboarding() {
  const { refresh, signOut } = useSession();
  const [step, setStep] = useState<Step>(1);

  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [levels, setLevels] = useState<Record<SportId, number | null>>({ tennis: null, padel: null });
  const [languages, setLanguages] = useState<string[]>([]);
  const [programme, setProgramme] = useState("");
  const [studyYear, setStudyYear] = useState("");
  const [bio, setBio] = useState("");
  const [confirmedAge, setConfirmedAge] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(false);

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  function next() {
    const found: Record<string, string> = {};
    if (step === 1) {
      if (!firstName.trim()) found.firstName = "Tell us what to call you.";
      if (lastName.trim().length < 2 || !SURNAME.test(lastName.trim())) {
        found.lastName = "Your full surname, as it appears on your student card.";
      }
    }
    if (step === 2 && levels.tennis === null && levels.padel === null) {
      found.levels = "Choose a level for at least one sport.";
    }
    setErrors(found);
    if (Object.keys(found).length === 0) setStep((s) => (s + 1) as Step);
  }

  async function finish() {
    setFormError(null);
    setErrors({});
    setPending(true);
    try {
      await api("POST", "/onboarding", {
        firstName,
        lastName,
        tennisLevel: levels.tennis,
        padelLevel: levels.padel,
        languages,
        programme,
        studyYear,
        bio,
        confirmedAge,
        acceptedTerms,
      });
      await refresh(); // the root layout moves on to the app by itself
    } catch (e) {
      if (e instanceof ApiError) {
        setErrors(e.fields ?? {});
        setFormError(e.fields ? null : e.message);
        // Send them back to the step that holds the first problem.
        const f = e.fields ?? {};
        if (f.firstName || f.lastName) setStep(1);
        else if (f.tennisLevel || f.padelLevel || f.languages) setStep(2);
      } else {
        setFormError("We could not reach Deuce. Check your connection.");
      }
      setPending(false);
    }
  }

  /** Clears a field's error as soon as it is changed, so red means "still wrong". */
  const clear = (...keys: string[]) =>
    setErrors((all) => {
      const next = { ...all };
      for (const k of keys) delete next[k];
      return next;
    });

  const toggleLanguage = (l: string) =>
    setLanguages((all) => (all.includes(l) ? all.filter((x) => x !== l) : [...all, l].slice(0, 6)));

  const openLegal = (page: string) => WebBrowser.openBrowserAsync(`${env.EXPO_PUBLIC_API_URL}/legal/${page}`);

  return (
    <Screen
      bare
      footer={
        <>
          {step < 3 ? (
            <Button label="Continue" onPress={next} />
          ) : (
            <Button label="Create my profile" onPress={finish} pending={pending} />
          )}
          <Button
            variant="quiet"
            label={step === 1 ? "Use a different email" : "Back"}
            onPress={() => (step === 1 ? signOut() : setStep((s) => (s - 1) as Step))}
          />
        </>
      }
    >
      <Text style={styles.steps}>Step {step} of 3</Text>

      {step === 1 ? (
        <>
          <Heading
            title="What should other players call you?"
            lead="Your name is what people see before they join your game."
          />
          <Field
            label="First name"
            value={firstName}
            onChangeText={(v) => (setFirstName(v), clear("firstName"))}
            placeholder="Mara"
            textContentType="givenName"
            autoComplete="given-name"
            error={errors.firstName}
          />
          <Field
            label="Surname"
            hint="In full, as on your student card."
            value={lastName}
            onChangeText={(v) => (setLastName(v), clear("lastName"))}
            placeholder="Vitali"
            textContentType="familyName"
            autoComplete="family-name"
            error={errors.lastName}
          />
        </>
      ) : null}

      {step === 2 ? (
        <>
          <Heading
            title="Tell us about your game"
            lead="All of this is changeable later, and none of it locks you out of anything."
          />
          {SPORTS.map((sport) => {
            const chosen = levels[sport.id];
            const level = LEVELS.find((l) => l.value === chosen);
            return (
              <View key={sport.id} style={styles.sport}>
                <Text style={styles.sportName}>{sport.label}</Text>
                <View style={styles.chips}>
                  <Chip
                    label="I don't play"
                    selected={chosen === null}
                    onPress={() => setLevels((l) => ({ ...l, [sport.id]: null }))}
                  />
                  {LEVELS.map((l) => (
                    <Chip
                      key={l.value}
                      label={`${l.value} ${l.name}`}
                      selected={chosen === l.value}
                      onPress={() => (setLevels((all) => ({ ...all, [sport.id]: l.value })), clear("levels", "tennisLevel", "padelLevel"))}
                    />
                  ))}
                </View>
                {level ? <Text style={text.small}>{level.tell}</Text> : null}
              </View>
            );
          })}
          {errors.levels ? <FormError message={errors.levels} /> : null}

          <Text style={styles.sportName}>Languages you play in</Text>
          <View style={[styles.chips, { marginBottom: 8 }]}>
            {COMMON_LANGUAGES.map((l) => (
              <Chip key={l} label={l} selected={languages.includes(l)} onPress={() => toggleLanguage(l)} />
            ))}
          </View>
        </>
      ) : null}

      {step === 3 ? (
        <>
          <Heading title="One last thing" lead="Two optional details, and the rules everybody plays by." />
          <Field
            label="Programme"
            optional
            value={programme}
            onChangeText={setProgramme}
            placeholder="MSc Finance"
            error={errors.programme}
          />
          <Field
            label="Year"
            optional
            value={studyYear}
            onChangeText={setStudyYear}
            placeholder="2nd year"
            error={errors.studyYear}
          />
          <Field
            label="Anything you want people to know"
            optional
            hint="One or two lines. This is where “I started in October and I am still bad” goes, and it works."
            value={bio}
            onChangeText={setBio}
            placeholder="Played for a club until I moved. Happy to hit with anyone who wants to rally."
            multiline
            maxLength={280}
            style={{ minHeight: 96, paddingTop: 14, textAlignVertical: "top" }}
            error={errors.bio}
          />

          <Text style={[styles.sportName, { marginTop: 8 }]}>Before you start</Text>
          <Check checked={confirmedAge} onPress={() => (setConfirmedAge((v) => !v), clear("confirmedAge"))}>
            <Text style={text.body}>
              I am <Text style={text.strong}>18 or over</Text>. Deuce sends people to meet strangers at courts,
              sometimes late, so it is for adults only.
            </Text>
          </Check>
          {errors.confirmedAge ? <FormError message={errors.confirmedAge} /> : null}
          <Check checked={acceptedTerms} onPress={() => (setAcceptedTerms((v) => !v), clear("acceptedTerms"))}>
            <Text style={text.body}>
              I agree to play by the{" "}
              <Text style={text.link} onPress={() => openLegal("community")}>
                community rules
              </Text>{" "}
              and the{" "}
              <Text style={text.link} onPress={() => openLegal("terms")}>
                terms
              </Text>
              .
            </Text>
          </Check>
          {errors.acceptedTerms ? <FormError message={errors.acceptedTerms} /> : null}
          <FormError message={formError} />
        </>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  steps: { fontSize: 13, fontWeight: "600", letterSpacing: 0.5, color: colors.courtText, marginBottom: 8 },
  sport: { gap: 10, marginBottom: 24 },
  sportName: { fontSize: 16, fontWeight: "700", color: colors.ink, marginBottom: 10 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
});
