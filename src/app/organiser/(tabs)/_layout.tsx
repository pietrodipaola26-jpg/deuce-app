import { Tabs } from "expo-router";
import { SymbolView, type SymbolViewProps } from "expo-symbols";

import { face } from "@/constants/fonts";
import { colors } from "@/constants/theme";
import { useAlerts } from "@/lib/alerts";
import { useSession } from "@/lib/session";

/**
 * THE ORGANISER'S PLACES (O3), as the website's organiser navigation has them:
 * Home, Members, Alerts, with Events and the profile and settings under Me.
 */
export default function OrganiserTabsLayout() {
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
      <Tabs.Screen name="events" options={{ title: "My events", tabBarLabel: "Events", tabBarIcon: icon("flag") }} />
      <Tabs.Screen name="members" options={{ title: "Members", tabBarIcon: icon("person.2") }} />
      <Tabs.Screen
        name="alerts"
        options={{
          title: "Alerts",
          tabBarIcon: icon("bell"),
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
