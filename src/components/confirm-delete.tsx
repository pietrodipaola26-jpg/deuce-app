import { useState } from "react";
import { Modal, View } from "react-native";

import { Screen } from "@/components/screen";
import { Button, Field, FormError, Heading } from "@/components/ui";

/**
 * "Type DELETE to confirm", for deleting an account (a player's or an
 * organiser's). It is the app's own sheet, not iOS's text prompt: on iOS 27 the
 * prompt drops taps on a long button title such as "Delete my account for
 * good", so the account was never deleted. Mount it only while it is open, so
 * it starts empty each time.
 */
export function ConfirmDelete({
  title,
  message,
  confirmLabel,
  keepLabel,
  mismatch,
  onConfirm,
  onClose,
}: {
  title: string;
  message: string;
  confirmLabel: string;
  keepLabel: string;
  /** Said when the box does not read DELETE. */
  mismatch: string;
  /** Deletes; throws an Error whose message is shown as written. */
  onConfirm: () => Promise<void>;
  onClose: () => void;
}) {
  const [typed, setTyped] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function confirm() {
    if (typed.trim() !== "DELETE") {
      setError(mismatch);
      return;
    }
    setError(null);
    setPending(true);
    try {
      await onConfirm();
    } catch (e) {
      setError(e instanceof Error ? e.message : "We could not do that just now. Please try again.");
      setPending(false);
    }
  }

  return (
    <Modal visible animationType="slide" presentationStyle="pageSheet" onRequestClose={pending ? undefined : onClose}>
      {/* The buttons sit under the box rather than in a footer: in a page sheet
          the footer does not rise far enough, and the keyboard hid "Keep". */}
      <Screen>
        <Heading title={title} lead={message} />
        <Field
          label="Type DELETE to confirm"
          value={typed}
          onChangeText={(t) => {
            setTyped(t);
            setError(null);
          }}
          autoFocus
          autoCapitalize="characters"
          autoCorrect={false}
          autoComplete="off"
          spellCheck={false}
          returnKeyType="done"
          maxLength={12}
        />
        <View style={{ gap: 4 }}>
          <FormError message={error} />
          <Button variant="danger" label={confirmLabel} onPress={confirm} pending={pending} />
          <Button variant="quiet" label={keepLabel} onPress={onClose} disabled={pending} />
        </View>
      </Screen>
    </Modal>
  );
}
