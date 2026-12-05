import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, View } from "react-native";

import { CheckIcon } from "@/components/icons";
import { Text } from "@/components/text";
import { FormError, text } from "@/components/ui";
import { colors, lift } from "@/constants/theme";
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

  const list = blocks.data ?? [];

  return (
    <ScrollView style={styles.page} contentContainerStyle={styles.content}>
      <Text style={styles.lead}>
        When you block someone you stop seeing each other&apos;s games, profiles and messages, and neither of you can
        join a game the other is in. They are not told.
      </Text>
      <FormError message={change.error instanceof ApiError ? change.error.message : change.error ? "We could not do that just now." : null} />
      {blocks.isPending ? (
        <ActivityIndicator style={{ marginTop: 40 }} color={colors.inkFaint} />
      ) : list.length === 0 ? (
        <View style={styles.empty}>
          <View style={styles.emptyMark}>
            <CheckIcon size={28} color={colors.courtText} />
          </View>
          <Text style={styles.emptyTitle}>You have not blocked anybody.</Text>
          <Text style={[text.small, { textAlign: "center" }]}>
            Block someone from their profile. If they did something wrong, report them too so a moderator can look.
          </Text>
        </View>
      ) : (
        <View style={styles.list}>
          {list.map((b, i) => {
            const name = [b.first_name, b.last_name].filter(Boolean).join(" ") || "A member";
            const initials = `${b.first_name?.trim()[0] ?? "?"}${b.last_name?.trim()[0] ?? ""}`.toUpperCase();
            return (
              <View key={b.player_id} style={[styles.row, i > 0 && styles.rule]}>
                {/* Grey on purpose: a blocked member has no colour here. */}
                <View style={styles.initials}>
                  <Text style={styles.initialsText} allowFontScaling={false}>
                    {initials}
                  </Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.name}>{name}</Text>
                  <Text style={text.small}>Blocked {formatDayMonth(b.blocked_at)}</Text>
                </View>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Unblock ${name}`}
                  disabled={change.isPending}
                  onPress={() => unblock(b.player_id, name)}
                  style={({ pressed }) => [styles.unblock, pressed && { opacity: 0.7 }]}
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
  content: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 48 },
  lead: { fontSize: 16, lineHeight: 23, fontWeight: "500", color: colors.inkSoft },
  list: { marginTop: 20, backgroundColor: colors.surface, borderRadius: 22, ...lift },
  row: { flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 16, paddingVertical: 13 },
  rule: { borderTopWidth: 1, borderTopColor: colors.line },
  initials: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.chip, alignItems: "center", justifyContent: "center" },
  initialsText: { fontSize: 14, fontWeight: "700", color: colors.inkFaint },
  name: { fontSize: 16, fontWeight: "700", color: colors.ink },
  unblock: { height: 34, paddingHorizontal: 14, borderRadius: 999, borderWidth: 1.5, borderColor: colors.rule, justifyContent: "center" },
  unblockText: { fontSize: 13, fontWeight: "700", color: colors.ink },
  empty: { alignItems: "center", gap: 8, marginTop: 40, paddingHorizontal: 20 },
  emptyMark: { width: 64, height: 64, borderRadius: 32, backgroundColor: colors.courtWash, alignItems: "center", justifyContent: "center" },
  emptyTitle: { marginTop: 6, fontFamily: "display", fontSize: 20, fontWeight: "800", letterSpacing: -0.6, color: colors.ink, textAlign: "center" },
});
