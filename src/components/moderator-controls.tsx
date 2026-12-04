import { Alert, StyleSheet, View } from "react-native";

import { Text } from "@/components/text";
import { Button } from "@/components/ui";
import { colors } from "@/constants/theme";
import { ApiError } from "@/lib/api";
import { useModeratorAction } from "@/lib/moderation";

/**
 * A MODERATOR'S CONTROLS (M2), shown only to a moderator. The routes check
 * again (403), and so does each database function. A reason is required every
 * time, because it is what the people affected are told.
 */
function useAct() {
  const action = useModeratorAction();
  const run = (method: "POST" | "DELETE", path: string, reason?: string) =>
    action.mutate(
      { method, path, body: { reason: reason ?? "" } },
      {
        onSuccess: (r) => r.message && Alert.alert("Done", r.message),
        onError: (e) => Alert.alert("Not done", e instanceof ApiError ? e.message : "We could not do that just now."),
      },
    );
  return { run, pending: action.isPending };
}

function ask(title: string, message: string, confirm: string, then: (reason: string) => void) {
  Alert.prompt(title, message, [{ text: "Back", style: "cancel" }, { text: confirm, style: "destructive", onPress: (r?: string) => then(r ?? "") }], "plain-text");
}

/** On a player's page: suspend, or lift a suspension. Not offered for a closed account. */
export function SuspendControl({ memberId, name, suspended, reason }: { memberId: string; name: string; suspended: boolean; reason: string | null }) {
  const { run, pending } = useAct();
  return (
    <View style={s.box}>
      <Text style={s.title}>Moderator</Text>
      {suspended ? <Text style={s.small}>Suspended.{reason ? ` ${reason}` : ""}</Text> : null}
      <Button
        variant="quiet"
        pending={pending}
        label={suspended ? `Lift ${name}'s suspension` : `Suspend ${name}`}
        onPress={() =>
          suspended
            ? ask("Lift the suspension?", "Why are you lifting it? They are told this.", "Lift it", (r) => run("POST", `/members/${memberId}/restore`, r))
            : ask(
                `Suspend ${name}?`,
                "Why? They are told this. Their upcoming games are cleared and everybody affected is told, without the reason.",
                "Suspend",
                (r) => run("POST", `/members/${memberId}/suspend`, r),
              )
        }
      />
    </View>
  );
}

/** On a game: take it down, for a game that should not be on Deuce at all. */
export function TakeDownControl({ gameId }: { gameId: string }) {
  const { run, pending } = useAct();
  return (
    <View style={s.box}>
      <Text style={s.title}>Moderator</Text>
      <Text style={s.small}>For a fake, a duplicate, or a game a report shows is unsafe. Everyone in it is told, without your name.</Text>
      <Button
        variant="quiet"
        pending={pending}
        label="Take this game down"
        onPress={() => ask("Take this game down?", "Why? The people in the game are told this.", "Take it down", (r) => run("POST", `/games/${gameId}/cancel`, r))}
      />
    </View>
  );
}

/** In a reported game's thread: remove one message; the original stays in the log. */
export function confirmRemoveMessage(run: (reason: string) => void) {
  ask("Remove this message?", "The thread shows it was removed by a moderator. The original stays in the log. Why? (for the log)", "Remove", run);
}

const s = StyleSheet.create({
  box: { marginTop: 24, borderWidth: 1, borderColor: colors.line, borderRadius: 16, padding: 14, gap: 6, backgroundColor: colors.surface },
  title: { fontSize: 15, fontWeight: "700", color: colors.ink },
  small: { fontSize: 13, lineHeight: 18, color: colors.inkSoft },
});
