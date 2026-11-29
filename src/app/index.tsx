import { View } from "react-native";

import { Screen } from "@/components/screen";
import { Button, Heading } from "@/components/ui";
import { useSession } from "@/lib/session";

/**
 * Home, for now. The games feed replaces it next (CLAUDE.md, "Order of work").
 */
export default function Home() {
  const { profile, signOut } = useSession();

  return (
    <Screen>
      <View style={{ marginTop: 24 }}>
        <Heading
          title={`Welcome, ${profile?.first_name ?? "player"}`}
          lead="You are in. The games feed arrives here next."
        />
        <Button variant="quiet" label="Sign out" onPress={signOut} />
      </View>
    </Screen>
  );
}
