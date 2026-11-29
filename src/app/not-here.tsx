import { Linking, View } from "react-native";

import { Screen } from "@/components/screen";
import { Button, Heading } from "@/components/ui";
import { env } from "@/lib/env";
import { useSession } from "@/lib/session";

/**
 * For the two kinds of account the app does not serve: an organiser, which
 * runs events from the website, and a closed account, which the website
 * explains in full.
 */
export default function NotHere() {
  const { stage, profile, signOut } = useSession();
  const organiser = stage === "organiser";
  const suspended = !!profile?.suspended_at && !profile.banned_at && !profile.closed_at;

  return (
    <Screen bare>
      <View style={{ marginTop: 80 }}>
        <Heading
          title={
            organiser ? "Organisers use the website" : suspended ? "This account is suspended." : "This account has been closed."
          }
          lead={
            organiser
              ? "The app is for players for now. Your events, games and members are all on deucematch.uk."
              : suspended
                ? "A student moderator suspended this account. You cannot join or post games, and your upcoming games were cancelled or left. A suspension can be lifted by the moderator, and you are told when it is."
                : "You cannot join or post games. The website explains why and what you can do."
          }
        />
        <Button label="Open deucematch.uk" onPress={() => Linking.openURL(env.EXPO_PUBLIC_API_URL)} />
        <Button variant="quiet" label="Log out" onPress={signOut} />
      </View>
    </Screen>
  );
}
