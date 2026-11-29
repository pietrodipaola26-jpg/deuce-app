import { Tabs } from "expo-router";
import { SymbolView, type SymbolViewProps } from "expo-symbols";

import { face } from "@/constants/fonts";
import { colors } from "@/constants/theme";
import { useAlerts } from "@/lib/alerts";
import { useSession } from "@/lib/session";

/**
 * THE PLACES A MEMBER GOES, as the website's navigation has them (Home, Games,
 * Alerts, with Post a game on the pages), plus My games and Me, which the
 * website reaches from Home and from the avatar menu. Events joins them with
 * the events screens.
 */
export default function TabsLayout() {
  const { profile } = useSession();
  const alerts = useAlerts(profile?.id);
  const unread = alerts.data?.filter((a) => !a.read_at).length ?? 0;

  return (
    <Tabs
      screenOptions={{
        headerShadowVisible: false,
        headerStyle: { backgroundColor: colors.paper },
        headerTintColor: colors.ink,
        headerTitleStyle: { fontFamily: face("display", 600) },
        tabBarLabelStyle: { fontFamily: face("text", 600) },
        sceneStyle: { backgroundColor: colors.paper },
        tabBarStyle: { backgroundColor: colors.surface },
        tabBarActiveTintColor: colors.courtText,
        tabBarInactiveTintColor: colors.inkFaint,
      }}
    >
      <Tabs.Screen name="index" options={{ title: "Home", tabBarIcon: icon("house") }} />
      <Tabs.Screen name="games" options={{ title: "Games", tabBarIcon: icon("sportscourt") }} />
      <Tabs.Screen name="events" options={{ title: "Events", tabBarIcon: icon("flag") }} />
      <Tabs.Screen name="my-games" options={{ title: "My games", tabBarIcon: icon("calendar") }} />
      <Tabs.Screen
        name="alerts"
        options={{
          title: "Alerts",
          tabBarIcon: icon("bell"),
          // The website's count badge: court green, "9+" past nine.
          tabBarBadge: unread === 0 ? undefined : unread > 9 ? "9+" : unread,
          tabBarBadgeStyle: { backgroundColor: colors.court, color: colors.ink, fontFamily: face("display", 600) },
        }}
      />
      <Tabs.Screen name="settings" options={{ title: "Settings", tabBarLabel: "Me", tabBarIcon: icon("person") }} />
    </Tabs>
  );
}

function icon(name: SymbolViewProps["name"]) {
  function TabIcon({ color, size }: { color: SymbolViewProps["tintColor"]; size: number }) {
    return <SymbolView name={name} tintColor={color} size={size} />;
  }
  return TabIcon;
}
