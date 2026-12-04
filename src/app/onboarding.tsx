import * as WebBrowser from "expo-web-browser";
import { useState } from "react";
import { StyleSheet, View } from "react-native";

import { FlowTop } from "@/components/flow";
import { ArrowRightIcon } from "@/components/icons";
import { LevelCards } from "@/components/level-cards";
import { Text } from "@/components/text";
import { Screen } from "@/components/screen";
import { Button, Check, Chip, Field, FormError, Segmented, text } from "@/components/ui";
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
  const [sport, setSport] = useState<SportId>("tennis");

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
      // A new step starts at its top, not where the last one was scrolled to.
      key={step}
      bare
      footer={
        <>
          {step < 3 ? (
            <Button label="Continue" onPress={next} icon={ArrowRightIcon} />
          ) : (
            <Button label="Start playing" onPress={finish} pending={pending} icon={ArrowRightIcon} />
          )}
          {step === 1 ? <Button variant="quiet" label="Use a different email" onPress={signOut} /> : null}
        </>
      }
    >
      <FlowTop onBack={step > 1 ? () => setStep((s) => (s - 1) as Step) : undefined} step={step} of={3} />

      {step === 1 ? (
        <>
          <Text style={text.h1} accessibilityRole="header">
            What should other players call you?
          </Text>
          <Text style={[text.body, styles.lead]}>
            Your name is shown to other members only. Nobody outside Deuce sees it, and there are no photographs.
          </Text>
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
          <Text style={text.h1} accessibilityRole="header">
            How well do you play?
          </Text>
          <Text style={[text.body, styles.lead]}>
            Pick what sounds like you, for each sport you play: almost nobody is the same at both. It decides which games
            you can join, so be honest rather than modest. You can change it any time.
          </Text>
          <Segmented
            options={SPORTS.map((sp) => {
              const l = LEVELS.find((x) => x.value === levels[sp.id]);
              return { value: sp.id, label: l ? `${sp.label} · ${l.value}` : sp.label };
            })}
            value={sport}
            onChange={setSport}
          />
          <View style={styles.cards}>
            <LevelCards
              value={levels[sport]}
              none={`I do not play ${sport}`}
              onChange={(v) => (setLevels((all) => ({ ...all, [sport]: v })), clear("levels", "tennisLevel", "padelLevel"))}
            />
          </View>
          {errors.levels ? <FormError message={errors.levels} /> : null}

          <Text style={[styles.sportName, { marginTop: 24 }]}>Which languages are you happy playing in?</Text>
          <Text style={[text.small, { marginBottom: 10 }]}>This is the first thing an exchange student looks for.</Text>
          <View style={[styles.chips, { marginBottom: 8 }]}>
            {COMMON_LANGUAGES.map((l) => (
              <Chip key={l} label={l} selected={languages.includes(l)} onPress={() => toggleLanguage(l)} />
            ))}
          </View>
        </>
      ) : null}

      {step === 3 ? (
        <>
          <Text style={text.h1} accessibilityRole="header">
            One last thing
          </Text>
          <Text style={[text.body, styles.lead]}>Two optional details, and the rules everybody plays by.</Text>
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
              </Text>
              : turn up when I say I will, treat other players decently, and accept that missed games and reports go on my
              record. I also accept the{" "}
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
  lead: { marginTop: 10, marginBottom: 22 },
  cards: { marginTop: 16 },
  sportName: { fontSize: 16, fontWeight: "700", color: colors.ink, marginBottom: 10 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
});
