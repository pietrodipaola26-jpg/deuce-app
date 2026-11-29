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
  const { stage, signOut } = useSession();
  const organiser = stage === "organiser";

  return (
    <Screen bare>
      <View style={{ marginTop: 80 }}>
        <Heading
          title={organiser ? "Organisers use the website" : "This account is closed"}
          lead={
            organiser
              ? "The app is for players for now. Your events, games and members are all on deucematch.uk."
              : "It can no longer join or post games. The website explains why and what you can do."
          }
        />
        <Button label="Open deucematch.uk" onPress={() => Linking.openURL(env.EXPO_PUBLIC_API_URL)} />
        <Button variant="quiet" label="Sign out" onPress={signOut} />
      </View>
    </Screen>
  );
}
