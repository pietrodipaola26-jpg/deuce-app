import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, View } from "react-native";

import { Text } from "@/components/text";
import { FormError, text } from "@/components/ui";
import { colors } from "@/constants/theme";
import { ApiError } from "@/lib/api";
import { useBlocks, useSetBlock } from "@/lib/blocks";
import { formatDayMonth } from "@/lib/format";

/**
 * BLOCKED MEMBERS, the website's card in Settings (00053). Only the people you
 * blocked: nobody can see who has blocked them.
 */
export default function Blocked() {
  const blocks = useBlocks();
  const change = useSetBlock();

  function unblock(playerId: string, name: string) {
    Alert.alert(`Unblock ${name}?`, "You will see each other's games, profiles and messages again.", [
      { text: "Cancel", style: "cancel" },
      { text: "Unblock", onPress: () => change.mutate({ playerId, blocked: false }) },
    ]);
  }

  return (
    <ScrollView style={styles.page} contentContainerStyle={styles.content}>
      <Text style={styles.lead}>
        When you block someone you stop seeing each other&apos;s games, profiles and messages, and neither of you can
        join a game the other is in. They are not told.
      </Text>
      <FormError message={change.error instanceof ApiError ? change.error.message : change.error ? "We could not do that just now." : null} />
      {blocks.isPending ? (
        <ActivityIndicator style={{ marginTop: 40 }} color={colors.inkFaint} />
      ) : (blocks.data ?? []).length === 0 ? (
        <Text style={[text.body, { marginTop: 24 }]}>
          You have not blocked anybody. Block someone from their profile.
        </Text>
      ) : (
        <View style={styles.list}>
          {(blocks.data ?? []).map((b) => {
            const name = [b.first_name, b.last_name].filter(Boolean).join(" ") || "A member";
            return (
              <View key={b.player_id} style={styles.row}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.name}>{name}</Text>
                  <Text style={styles.since}>Since {formatDayMonth(b.blocked_at)}</Text>
                </View>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Unblock ${name}`}
                  disabled={change.isPending}
                  onPress={() => unblock(b.player_id, name)}
                  style={styles.unblock}
                >
                  <Text style={styles.unblockText}>Unblock</Text>
                </Pressable>
              </View>
            );
          })}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.paper },
  content: { padding: 20, paddingBottom: 48 },
  lead: { fontSize: 15, lineHeight: 22, color: colors.inkSoft },
  list: { marginTop: 20, backgroundColor: colors.surface, borderRadius: 16, borderWidth: 1, borderColor: colors.line },
  row: { flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 16, paddingVertical: 14, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.line },
  name: { fontSize: 15, fontWeight: "600", color: colors.ink },
  since: { marginTop: 2, fontSize: 12, color: colors.inkFaint },
  unblock: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999, borderWidth: 1, borderColor: colors.line },
  unblockText: { fontSize: 14, fontWeight: "600", color: colors.ink },
});
