import { Tabs } from "expo-router";
import { SymbolView, type SymbolViewProps } from "expo-symbols";

import { Dock } from "@/components/dock";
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
    <Tabs tabBar={(props) => <Dock {...props} />} screenOptions={tabScreenOptions}>
      <Tabs.Screen name="index" options={{ title: "Home", tabBarIcon: icon("house") }} />
      <Tabs.Screen name="games" options={{ title: "Games", tabBarIcon: icon("sportscourt") }} />
      <Tabs.Screen name="events" options={{ title: "Events", tabBarIcon: icon("flag") }} />
      <Tabs.Screen name="my-games" options={{ title: "My games", tabBarIcon: icon("calendar") }} />
      <Tabs.Screen
        name="alerts"
        options={{
          title: "Alerts",
          tabBarIcon: icon("bell"),
          // The count, "9+" past nine; the dock draws it as a clay bubble.
          tabBarBadge: unread === 0 ? undefined : unread > 9 ? "9+" : unread,
        }}
      />
      <Tabs.Screen name="settings" options={{ title: "Settings", tabBarLabel: "Me", tabBarIcon: icon("person") }} />
    </Tabs>
  );
}

/** A tab's header: the page's title on the left, large, on the chalk ground. */
const tabScreenOptions = {
  headerShadowVisible: false,
  headerStyle: { backgroundColor: colors.paper },
  headerTintColor: colors.ink,
  headerTitleAlign: "left",
  headerTitleStyle: { fontFamily: face("display", 800), fontSize: 26, letterSpacing: -0.8 },
  sceneStyle: { backgroundColor: colors.paper },
} as const;

function icon(name: SymbolViewProps["name"]) {
  function TabIcon({ color, size }: { color: SymbolViewProps["tintColor"]; size: number }) {
    return <SymbolView name={name} tintColor={color} size={size} />;
  }
  return TabIcon;
}
