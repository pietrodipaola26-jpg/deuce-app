import type { ComponentProps } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import type { Tabs } from "expo-router";

import { Text } from "@/components/text";
import { colors } from "@/constants/theme";

/** What Expo Router hands a custom tab bar, without importing bottom-tabs ourselves. */
type TabBarProps = Parameters<NonNullable<ComponentProps<typeof Tabs>["tabBar"]>>[0];

/**
 * THE FLOATING TAB BAR: a night pill of round icons, the open tab in acid green.
 *
 * It sits under the page rather than over it, so no screen needs extra space at
 * the bottom. Each tab keeps its icon, title and badge in its own options (the
 * layouts set them as usual), and presses send the same events as the standard
 * bar, so tapping the open tab still scrolls its list to the top.
 */
export function Dock({ state, descriptors, emitter, navigateToTab, insets }: TabBarProps) {
  return (
    <View style={[styles.wrap, { paddingBottom: Math.max(insets.bottom - 6, 14) }]}>
      <View style={styles.pill} accessibilityRole="tablist">
        {state.routes.map((route, index) => {
          const { options } = descriptors[route.key];
          const focused = state.index === index;
          const name =
            options.tabBarAccessibilityLabel ??
            (typeof options.tabBarLabel === "string" ? options.tabBarLabel : undefined) ??
            options.title ??
            route.name;
          const badge = options.tabBarBadge;
          const color = focused ? colors.ink : colors.muted;

          function onPress() {
            const event = emitter.emit({ type: "tabPress", target: route.key, canPreventDefault: true });
            if (!focused && !event.defaultPrevented) navigateToTab(route.key);
          }

          function onLongPress() {
            emitter.emit({ type: "tabLongPress", target: route.key });
          }

          return (
            <Pressable
              key={route.key}
              accessibilityRole="tab"
              accessibilityState={{ selected: focused }}
              // Worded as the standard iOS tab bar words it, which the journeys look for.
              accessibilityLabel={`${name}, tab, ${index + 1} of ${state.routes.length}${badge != null ? `, ${badge} new` : ""}`}
              testID={options.tabBarButtonTestID}
              onPress={onPress}
              onLongPress={onLongPress}
              hitSlop={4}
              style={({ pressed }) => [styles.item, focused && styles.itemOn, pressed && !focused && styles.itemPressed]}
            >
              {options.tabBarIcon?.({ focused, color, size: 22 })}
              {badge != null ? (
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>{badge}</Text>
                </View>
              ) : null}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { backgroundColor: colors.paper, paddingHorizontal: 16, paddingTop: 8 },
  pill: {
    height: 68,
    borderRadius: 999,
    backgroundColor: colors.band,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-around",
    paddingHorizontal: 6,
    shadowColor: colors.band,
    shadowOpacity: 0.35,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 10 },
  },
  item: { width: 50, height: 50, borderRadius: 25, alignItems: "center", justifyContent: "center" },
  itemOn: { backgroundColor: colors.court },
  itemPressed: { backgroundColor: colors.bandRaised },
  badge: {
    position: "absolute",
    top: 4,
    right: 2,
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    paddingHorizontal: 5,
    backgroundColor: colors.clay,
    borderWidth: 2,
    borderColor: colors.band,
    alignItems: "center",
    justifyContent: "center",
  },
  badgeText: { fontFamily: "display", fontSize: 10, lineHeight: 12, fontWeight: "800", color: colors.ink },
});
