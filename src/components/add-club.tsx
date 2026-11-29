import { useState } from "react";
import { Modal, StyleSheet, View } from "react-native";

import { Text } from "@/components/text";
import { Screen } from "@/components/screen";
import { Button, Chip, Field, FormError, Heading, text } from "@/components/ui";
import { colors } from "@/constants/theme";
import { api, ApiError } from "@/lib/api";
import { surfaceName } from "@/lib/format";

/**
 * ADDING A CLUB without leaving the game being posted, because the alternative
 * is not posting it. The website's fields and sentences; the server checks them
 * and the club lands unverified until a moderator confirms it.
 *
 * Only the surfaces of the game's sport are offered, so the new club is always
 * one the game can be played at.
 */
const SURFACES = { padel: ["padel"], tennis: ["clay", "hard", "grass"] } as const;

const ROOFS = [
  { id: "indoor", label: "Indoors all year" },
  { id: "winter", label: "Outdoors, covered in winter" },
  { id: "open", label: "Outdoors all year" },
] as const;

type Props = {
  sport: "tennis" | "padel";
  onClose: () => void;
  onAdded: (venueId: string, surface: string) => void;
};

/** Mounted only while open, so each opening starts with an empty form. */
export function AddClub({ sport, onClose, onAdded }: Props) {
  const [name, setName] = useState("");
  const [area, setArea] = useState("");
  const [address, setAddress] = useState("");
  const [travel, setTravel] = useState("");
  const [surface, setSurface] = useState<string>(SURFACES[sport][0]);
  const [roof, setRoof] = useState<(typeof ROOFS)[number]["id"]>("indoor");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function add() {
    setErrors({});
    setFormError(null);
    setPending(true);
    try {
      const { id } = await api<{ id: string }>("POST", "/venues", { name, area, address, travel, surface, roof });
      onAdded(id, surface);
    } catch (e) {
      if (e instanceof ApiError) {
        setErrors(e.fields ?? {});
        setFormError(e.message);
      } else {
        setFormError("We could not reach Deuce. Check your connection.");
      }
      setPending(false);
    }
  }

  return (
    <Modal visible animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <Screen
        footer={
          <>
            <Button label="Add the club" onPress={add} pending={pending} />
            <Button variant="quiet" label="Back" onPress={onClose} disabled={pending} />
          </>
        }
      >
        <Heading
          title="Add a club"
          lead="It will be available to everybody, marked as added by a player until a moderator confirms it. Only add clubs that really exist."
        />
        <Field label="Club name" value={name} onChangeText={setName} maxLength={80} placeholder="Canottieri Olona 1894" error={errors.name} />
        <Field label="Area of Milan" value={area} onChangeText={setArea} maxLength={60} placeholder="San Cristoforo" error={errors.area} />
        <Field
          label="Street address"
          optional
          value={address}
          onChangeText={setAddress}
          maxLength={160}
          placeholder="Alzaia Naviglio Grande 146, 20144"
          hint="Optional, and the one thing somebody who has never been cannot work out for themselves."
          error={errors.address}
        />
        <Field
          label="How do you get there from campus?"
          optional
          value={travel}
          onChangeText={setTravel}
          maxLength={120}
          hint="The detail people actually ask for. “2.8 km from campus, about 12 min by bike”."
          error={errors.travel}
        />

        <View style={styles.section}>
          <Text style={styles.title}>Surface</Text>
          <View style={styles.chips}>
            {SURFACES[sport].map((s) => (
              <Chip key={s} label={s === "padel" ? "Turf (padel)" : (surfaceName[s] ?? s)} selected={surface === s} onPress={() => setSurface(s)} />
            ))}
          </View>
          <FormError message={errors.surface} />
        </View>

        <View style={styles.section}>
          <Text style={styles.title}>Is it covered?</Text>
          <Text style={[text.small, { marginBottom: 10 }]}>Most Milan clay clubs go under a dome from October to April.</Text>
          <View style={styles.chips}>
            {ROOFS.map((r) => (
              <Chip key={r.id} label={r.label} selected={roof === r.id} onPress={() => setRoof(r.id)} />
            ))}
          </View>
          <FormError message={errors.roof} />
        </View>
        <FormError message={formError} />
      </Screen>
    </Modal>
  );
}

const styles = StyleSheet.create({
  section: { marginBottom: 24 },
  title: { fontSize: 16, fontWeight: "700", color: colors.ink, marginBottom: 10 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
});
