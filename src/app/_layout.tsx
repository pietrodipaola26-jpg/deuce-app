import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useFonts } from "expo-font";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";

import { face, fontFiles } from "@/constants/fonts";
import { colors } from "@/constants/theme";
import { useGameNudges } from "@/lib/alerts";
import { usePush } from "@/lib/push";
import { SessionProvider, useSession } from "@/lib/session";

SplashScreen.preventAutoHideAsync();

const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: 1, staleTime: 30_000 } },
});

/**
 * Which screens exist depends on how far the person has got, as on the
 * website: signed out sees only sign in; signed in but not onboarded sees only
 * onboarding; a member sees the app. Stack.Protected removes the others, so a
 * game link cannot jump past onboarding.
 */
function Routes() {
  const { stage } = useSession();

  // A font that fails to load is no reason to stay on the splash screen.
  const [fontsLoaded, fontsError] = useFonts(fontFiles);
  const ready = stage !== "loading" && (fontsLoaded || !!fontsError);

  useEffect(() => {
    if (ready) SplashScreen.hideAsync();
  }, [ready]);

  if (!ready) return null;

  return (
    <>
      <Stack
        screenOptions={{
          headerShadowVisible: false,
          headerStyle: { backgroundColor: colors.paper },
          headerTintColor: colors.ink,
          headerTitleStyle: { fontFamily: face("display", 600) },
          headerBackButtonDisplayMode: "minimal",
          contentStyle: { backgroundColor: colors.paper },
        }}
      >
        <Stack.Protected guard={stage === "unreachable"}>
          <Stack.Screen name="unreachable" options={{ headerShown: false }} />
        </Stack.Protected>
        <Stack.Protected guard={stage === "signedOut"}>
          <Stack.Screen name="sign-in" options={{ headerShown: false }} />
          <Stack.Screen name="code" options={{ headerShown: false }} />
        </Stack.Protected>
        <Stack.Protected guard={stage === "onboarding"}>
          <Stack.Screen name="onboarding" options={{ headerShown: false }} />
        </Stack.Protected>
        <Stack.Protected guard={stage === "organiserOnboarding"}>
          <Stack.Screen name="organiser-onboarding" options={{ headerShown: false }} />
        </Stack.Protected>
        <Stack.Protected guard={stage === "organiser"}>
          <Stack.Screen name="organiser/(tabs)" options={{ headerShown: false, title: "Home" }} />
          <Stack.Screen name="organiser/events/new" options={{ title: "Create event", presentation: "modal" }} />
          <Stack.Screen name="organiser/events/[id]" options={{ title: "" }} />
          <Stack.Screen name="organiser/games/[id]" options={{ title: "" }} />
          <Stack.Screen name="organiser/profile" options={{ title: "Your organisation" }} />
        </Stack.Protected>
        <Stack.Protected guard={stage === "closed"}>
          <Stack.Screen name="not-here" options={{ headerShown: false }} />
        </Stack.Protected>
        <Stack.Protected guard={stage === "member"}>
          <Stack.Screen name="(tabs)" options={{ headerShown: false, title: "Home" }} />
          <Stack.Screen name="games/[id]/index" options={{ title: "" }} />
          <Stack.Screen name="games/[id]/thread" options={{ title: "Thread" }} />
          {/* Players only, as on the website: an organiser has no player pages (O4). */}
          <Stack.Screen name="players/[id]" options={{ title: "" }} />
          <Stack.Screen name="games/new" options={{ title: "Post a game", presentation: "modal" }} />
          <Stack.Screen name="profile" options={{ title: "Your profile", presentation: "modal" }} />
          <Stack.Screen name="reports" options={{ title: "Report a player" }} />
          <Stack.Screen name="blocked" options={{ title: "Blocked members" }} />
          <Stack.Screen name="organisations/index" options={{ title: "" }} />
          <Stack.Screen name="organisations/[id]" options={{ title: "" }} />
          <Stack.Screen name="events/[id]" options={{ title: "" }} />
          <Stack.Screen name="feedback" options={{ title: "Feedback", presentation: "modal" }} />
          <Stack.Screen name="moderator" options={{ title: "Moderation" }} />
          <Stack.Screen name="numbers" options={{ title: "Numbers" }} />
        </Stack.Protected>
        {/* Both a player and an organiser report a player (00049). Last, so neither starts on it. */}
        <Stack.Protected guard={stage === "member" || stage === "organiser"}>
          <Stack.Screen name="report" options={{ title: "Report", presentation: "modal" }} />
        </Stack.Protected>
      </Stack>
      {stage === "member" ? <MemberEffects /> : null}
      {stage === "organiser" ? <OrganiserEffects /> : null}
    </>
  );
}

/**
 * What runs for a signed in member. After the Stack, so its screens exist when
 * a tapped notification opens one.
 */
function MemberEffects() {
  const { profile } = useSession();
  usePush(profile?.id);
  useGameNudges(profile?.id);
  return null;
}

/** An organiser gets its alerts as push too (O3); the game nudges are for players. */
function OrganiserEffects() {
  const { profile } = useSession();
  usePush(profile?.id);
  return null;
}

export default function RootLayout() {
  return (
    <QueryClientProvider client={queryClient}>
      <SessionProvider>
        <StatusBar style="dark" />
        <Routes />
      </SessionProvider>
    </QueryClientProvider>
  );
}
