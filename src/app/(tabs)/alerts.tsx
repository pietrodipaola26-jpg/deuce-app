import { Link, useFocusEffect } from "expo-router";
import { useCallback } from "react";
import { ActivityIndicator, FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from "react-native";

import { text } from "@/components/ui";
import { colors } from "@/constants/theme";
import { useAlerts, useMarkAlertsRead } from "@/lib/alerts";
import { formatDay, formatTime } from "@/lib/format";
import { useScreenRefresh } from "@/lib/refresh";
import { useSession } from "@/lib/session";

/**
 * ALERTS: somebody joined your game, wrote in a thread, rated you, a place
 * opened. The database writes each one as a row (no polling, no third party),
 * so the app reads them like the website does. Opening the screen marks them
 * read. Every alert about a game opens that game.
 */
export default function Alerts() {
  const { profile } = useSession();
  const alerts = useAlerts(profile?.id);
  const markRead = useMarkAlertsRead(profile?.id);
  const pull = useScreenRefresh(alerts.refetch);

  // Mark read when the screen is seen, not when the list first loads, so a
  // member who comes back later still sees which ones are new.
  useFocusEffect(
    useCallback(() => {
      return () => markRead.mutate();
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []),
  );

  return (
    <FlatList
      style={styles.page}
      contentContainerStyle={styles.list}
      data={alerts.data ?? []}
      keyExtractor={(a) => a.id}
      refreshControl={
        <RefreshControl {...pull} tintColor={colors.inkFaint} />
      }
      ItemSeparatorComponent={() => <View style={styles.rule} />}
      renderItem={({ item }) => {
        const body = (
          <View style={styles.row}>
            {item.read_at ? <View style={styles.dotSpace} /> : <View style={styles.dot} accessibilityLabel="New" />}
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={[styles.body, !item.read_at && styles.unread]}>{item.body}</Text>
              <Text style={text.small}>
                {formatDay(item.created_at)} {formatTime(item.created_at)}
              </Text>
            </View>
          </View>
        );
        return item.game_id ? (
          <Link href={{ pathname: "/games/[id]", params: { id: item.game_id } }} asChild>
            <Pressable accessibilityRole="button">{body}</Pressable>
          </Link>
        ) : (
          body
        );
      }}
      ListEmptyComponent={
        alerts.isPending ? (
          <ActivityIndicator style={{ marginTop: 40 }} color={colors.inkFaint} />
        ) : (
          <View style={styles.empty}>
            <Text style={styles.emptyTitle}>Nothing yet</Text>
            <Text style={[text.body, { textAlign: "center" }]}>
              {alerts.isError
                ? alerts.error.message
                : "When somebody joins your game, writes in a thread you are in, or rates you, it shows up here."}
            </Text>
          </View>
        )
      }
    />
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.paper },
  list: { padding: 16, paddingBottom: 40 },
  rule: { height: StyleSheet.hairlineWidth, backgroundColor: "#dfe6e1" },
  row: { flexDirection: "row", gap: 12, paddingVertical: 14, alignItems: "flex-start" },
  dot: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.courtDeep, marginTop: 6 },
  dotSpace: { width: 10 },
  body: { fontSize: 16, lineHeight: 22, color: colors.inkSoft },
  unread: { color: colors.ink, fontWeight: "600" },
  empty: { alignItems: "center", gap: 8, marginTop: 48, paddingHorizontal: 24 },
  emptyTitle: { fontSize: 20, fontWeight: "700", color: colors.ink },
});
