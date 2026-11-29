import * as WebBrowser from "expo-web-browser";
import { useState } from "react";

import { Button, Check, Field, FormError, text } from "@/components/ui";
import { Text } from "@/components/text";
import { ApiError } from "@/lib/api";
import { env } from "@/lib/env";

/**
 * An organisation's name, acronym and bio (00043), the website's OrganiserForm.
 * The same form sets them up after the first sign in and edits them afterwards;
 * setting up adds the organiser terms.
 */
export function OrganisationForm({
  mode,
  initial,
  onSubmit,
}: {
  mode: "onboarding" | "edit";
  initial?: { name: string; acronym: string; bio: string | null };
  onSubmit: (v: { name: string; acronym: string; bio: string; acceptedTerms: boolean }) => Promise<string | void>;
}) {
  const [name, setName] = useState(initial?.name ?? "");
  const [acronym, setAcronym] = useState(initial?.acronym ?? "");
  const [bio, setBio] = useState(initial?.bio ?? "");
  const [accepted, setAccepted] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function submit() {
    setPending(true);
    setFormError(null);
    setDone(null);
    try {
      const message = await onSubmit({ name, acronym: acronym.toUpperCase(), bio, acceptedTerms: accepted });
      setErrors({});
      if (message) setDone(message);
    } catch (e) {
      if (e instanceof ApiError) {
        setErrors(e.fields ?? {});
        setFormError(e.fields ? "Check the highlighted answers." : e.message);
      } else setFormError("We could not reach Deuce. Check your connection.");
    } finally {
      setPending(false);
    }
  }

  return (
    <>
      <Field label="Name of the organisation" hint="Shown to players. No other organiser can use it." value={name} onChangeText={setName} maxLength={60} error={errors.name} />
      <Field
        label="Acronym"
        hint="2 to 5 capital letters, shown as your avatar. No other organiser can use it."
        value={acronym}
        onChangeText={(v) => setAcronym(v.toUpperCase().replace(/[^A-Z]/g, ""))}
        autoCapitalize="characters"
        maxLength={5}
        error={errors.acronym}
      />
      <Field
        label="Bio"
        optional
        hint="A few lines about who you are and what you run."
        value={bio}
        onChangeText={setBio}
        multiline
        maxLength={400}
        style={{ minHeight: 88, paddingTop: 14, textAlignVertical: "top" }}
        error={errors.bio}
      />
      {mode === "onboarding" ? (
        <>
          <Check checked={accepted} onPress={() => setAccepted((a) => !a)}>
            <Text style={text.body}>
              I am authorised to act for this organisation, and I accept the{" "}
              <Text style={text.link} onPress={() => WebBrowser.openBrowserAsync(`${env.EXPO_PUBLIC_API_URL}/legal/organiser-terms`)}>
                organiser terms
              </Text>
              .
            </Text>
          </Check>
          {errors.acceptedTerms ? <FormError message={errors.acceptedTerms} /> : null}
        </>
      ) : null}
      <FormError message={formError} />
      {done ? <Text style={{ marginBottom: 8 }}>{done}</Text> : null}
      <Button label={mode === "onboarding" ? "Set up the organisation" : "Save"} onPress={submit} pending={pending} />
    </>
  );
}
