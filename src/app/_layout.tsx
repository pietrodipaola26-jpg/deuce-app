import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";

import { colors } from "@/constants/theme";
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

  useEffect(() => {
    if (stage !== "loading") SplashScreen.hideAsync();
  }, [stage]);

  if (stage === "loading") return null;

  return (
    <>
      <Stack
        screenOptions={{
          headerShadowVisible: false,
          headerStyle: { backgroundColor: colors.paper },
          headerTintColor: colors.ink,
          headerBackButtonDisplayMode: "minimal",
          contentStyle: { backgroundColor: colors.paper },
        }}
      >
        <Stack.Protected guard={stage === "signedOut"}>
          <Stack.Screen name="sign-in" options={{ headerShown: false }} />
          <Stack.Screen name="code" options={{ headerShown: false }} />
        </Stack.Protected>
        <Stack.Protected guard={stage === "onboarding"}>
          <Stack.Screen name="onboarding" options={{ headerShown: false }} />
        </Stack.Protected>
        <Stack.Protected guard={stage === "organiser" || stage === "closed"}>
          <Stack.Screen name="not-here" options={{ headerShown: false }} />
        </Stack.Protected>
        <Stack.Protected guard={stage === "member"}>
          <Stack.Screen name="index" options={{ title: "Games" }} />
          <Stack.Screen name="games/[id]/index" options={{ title: "" }} />
          <Stack.Screen name="games/[id]/thread" options={{ title: "Thread" }} />
          <Stack.Screen name="games/new" options={{ title: "Post a game", presentation: "modal" }} />
          <Stack.Screen name="my-games" options={{ title: "My games" }} />
          <Stack.Screen name="alerts" options={{ title: "Alerts" }} />
          <Stack.Screen name="settings" options={{ title: "Settings" }} />
          <Stack.Screen name="profile" options={{ title: "Your profile", presentation: "modal" }} />
          <Stack.Screen name="players/[id]" options={{ title: "" }} />
          <Stack.Screen name="report" options={{ title: "Report", presentation: "modal" }} />
          <Stack.Screen name="feedback" options={{ title: "Feedback", presentation: "modal" }} />
        </Stack.Protected>
      </Stack>
      {stage === "member" ? <Push /> : null}
    </>
  );
}

/** After the Stack, so its screens exist when a tapped notification opens one. */
function Push() {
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
