import { useEffect, useState } from "react";
import { Modal, View } from "react-native";

import { Screen } from "@/components/screen";
import { Button, Field, Heading } from "@/components/ui";

/**
 * "Why?", asked before something the people affected are told about:
 * cancelling a game, removing a player, a moderator's action. It is the app's
 * own sheet, not iOS's text prompt: on iOS 27 the prompt spends the first tap
 * on its button closing the keyboard, so "Cancel the game" seemed to do
 * nothing (see also components/confirm-delete.tsx).
 *
 * Call askReason from anywhere; ReasonSheetHost, mounted once in the root
 * layout, shows the sheet.
 */
export type ReasonAsk = {
  title: string;
  message: string;
  /** The button that goes ahead, such as "Cancel the game". */
  confirmLabel: string;
  /** The button that changes nothing, such as "Keep it". */
  keepLabel: string;
  /** The box's label. */
  label?: string;
  /** Gets the reason as typed, trimmed; empty when none was given. */
  onConfirm: (reason: string) => void;
};

let show: ((ask: ReasonAsk) => void) | null = null;

export function askReason(ask: ReasonAsk) {
  show?.(ask);
}

export function ReasonSheetHost() {
  const [ask, setAsk] = useState<ReasonAsk | null>(null);
  // Each ask gets a fresh sheet, so the box starts empty.
  const [count, setCount] = useState(0);

  useEffect(() => {
    show = (next) => {
      setAsk(next);
      setCount((c) => c + 1);
    };
    return () => {
      show = null;
    };
  }, []);

  if (!ask) return null;
  return <ReasonSheet key={count} ask={ask} onClose={() => setAsk(null)} />;
}

function ReasonSheet({
  ask,
  onClose,
}: {
  ask: ReasonAsk;
  onClose: () => void;
}) {
  const [reason, setReason] = useState("");

  function confirm() {
    onClose();
    ask.onConfirm(reason.trim());
  }

  return (
    <Modal
      visible
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      {/* The buttons sit under the box rather than in a footer: in a page sheet
          the footer does not rise far enough above the keyboard. */}
      <Screen>
        <Heading title={ask.title} lead={ask.message} />
        <Field
          label={ask.label ?? "Why?"}
          value={reason}
          onChangeText={setReason}
          autoFocus
          multiline
          maxLength={500}
          style={{ minHeight: 88, textAlignVertical: "top" }}
        />
        <View style={{ gap: 4 }}>
          <Button variant="danger" label={ask.confirmLabel} onPress={confirm} />
          <Button variant="quiet" label={ask.keepLabel} onPress={onClose} />
        </View>
      </Screen>
    </Modal>
  );
}
