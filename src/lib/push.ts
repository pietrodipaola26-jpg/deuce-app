import Constants from "expo-constants";
import * as Notifications from "expo-notifications";
import { IosAuthorizationStatus } from "expo-notifications";
import { router } from "expo-router";
import { useEffect } from "react";
import { Alert, AppState } from "react-native";

import { useAlerts } from "@/lib/alerts";
import { api } from "@/lib/api";
import { secureStorage } from "@/lib/secure-storage";

/**
 * PUSH NOTIFICATIONS. The database writes each alert and asks the website to
 * push it (00052); the app's part is to say which phone is whose, show the
 * banner, keep the icon's number right, and open the right screen on a tap.
 *
 * Everything here is a courtesy: the alert is on the Alerts screen anyway, so
 * a failure is swallowed rather than shown, and tried again at the next launch.
 */

// While the app is open, show the banner as if it were closed. The badge is
// set from the unread count below, not by the notification.
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

/** The token this phone registered, kept so signing out can take it back. */
const TOKEN_KEY = "deuce.push-token";

/** Longest that signing out waits for the server before going ahead. */
const FORGET_TIMEOUT_MS = 5000;

/** Say why, then ask. iOS shows its own question only once, so this does too. */
async function allowed(): Promise<boolean> {
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  if (current.ios?.status !== IosAuthorizationStatus.NOT_DETERMINED) return false;

  await new Promise<void>((done) => {
    Alert.alert(
      "Notifications",
      "Deuce can tell you when somebody joins your game or writes in its thread, and when a place opens for you.",
      [{ text: "Continue", onPress: () => done() }],
    );
  });
  const answer = await Notifications.requestPermissionsAsync({
    ios: { allowAlert: true, allowBadge: true, allowSound: true },
  });
  return answer.granted;
}

async function register(stillSignedIn: () => boolean): Promise<void> {
  if (!(await allowed())) return;

  // The id of the Expo project, written into app.json once the account exists.
  // Without it there is no push token, and nothing else changes.
  const projectId: string | undefined = Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId;
  if (!projectId) return;

  const { data: token } = await Notifications.getExpoPushTokenAsync({ projectId });
  if (!stillSignedIn()) return;
  await secureStorage.setItem(TOKEN_KEY, token);
  await api("POST", "/push-token", { token });
}

/**
 * Called before the session is cleared: this phone stops getting my alerts.
 * After an account deletion the server has already removed the token with the
 * account, so the call is refused, which is fine.
 */
export async function forgetPushToken(): Promise<void> {
  try {
    const token = await secureStorage.getItem(TOKEN_KEY);
    if (token) {
      let timer: ReturnType<typeof setTimeout> | undefined;
      try {
        await Promise.race([
          api("DELETE", "/push-token", { token }),
          new Promise((_, fail) => {
            timer = setTimeout(() => fail(new Error("timed out")), FORGET_TIMEOUT_MS);
          }),
        ]);
      } catch {
        // The server still thinks this phone is ours (offline, say), so stop
        // the phone receiving instead. Signing in again registers it afresh.
        await Notifications.unregisterForNotificationsAsync();
      } finally {
        clearTimeout(timer);
      }
      await secureStorage.removeItem(TOKEN_KEY);
    }
    // Nothing of this account stays on the phone for the next one to read or tap.
    Notifications.clearLastNotificationResponse();
    await Notifications.dismissAllNotificationsAsync();
    await Notifications.setBadgeCountAsync(0);
  } catch (e) {
    console.warn("[push] could not forget this phone", e);
  }
}

/** Everything push does for a signed in member. Rendered only for one. */
export function usePush(userId: string | undefined) {
  const alerts = useAlerts(userId);
  const refetch = alerts.refetch;

  // Register at sign in and each launch, and again on coming back to the app,
  // so allowing notifications in iOS Settings takes effect without a restart.
  useEffect(() => {
    if (!userId) return;
    let signedIn = true;
    let running = false;
    const run = async () => {
      if (running) return;
      running = true;
      try {
        await register(() => signedIn);
      } catch (e) {
        console.warn("[push] not registered", e);
      } finally {
        running = false;
      }
    };
    void run();
    const app = AppState.addEventListener("change", (state) => {
      if (state !== "active") return;
      void run();
      void refetch();
    });
    const token = Notifications.addPushTokenListener(() => void run());
    return () => {
      signedIn = false;
      app.remove();
      token.remove();
    };
  }, [userId, refetch]);

  // A push that arrives while the app is open means there is a new alert.
  useEffect(() => {
    const received = Notifications.addNotificationReceivedListener(() => void refetch());
    return () => received.remove();
  }, [refetch]);

  const unread = alerts.data?.filter((a) => !a.read_at).length;
  useEffect(() => {
    if (unread !== undefined) void Notifications.setBadgeCountAsync(unread);
  }, [unread]);

  // A tap opens the game the alert is about, or the Alerts screen. This also
  // covers the tap that started the app, once the member's screens exist.
  const response = Notifications.useLastNotificationResponse();
  useEffect(() => {
    if (!response || response.actionIdentifier !== Notifications.DEFAULT_ACTION_IDENTIFIER) return;
    Notifications.clearLastNotificationResponse();
    const gameId = response.notification.request.content.data?.gameId;
    if (typeof gameId === "string" && gameId) router.push({ pathname: "/games/[id]", params: { id: gameId } });
    // Alerts is a tab: go back down to it rather than stack a second copy.
    else router.dismissTo("/alerts");
    void refetch();
  }, [response, refetch]);
}
