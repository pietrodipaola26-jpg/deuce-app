import { useQuery } from "@tanstack/react-query";
import { ActivityIndicator, View } from "react-native";

import { OrganisationForm } from "@/components/organisation-form";
import { Screen } from "@/components/screen";
import { Text } from "@/components/text";
import { Button, Heading, text } from "@/components/ui";
import { colors } from "@/constants/theme";
import { api } from "@/lib/api";
import { useSession } from "@/lib/session";
import { supabase } from "@/lib/supabase";

/**
 * SETTING UP THE ORGANISATION, after an organiser's first sign in (00043), as
 * the website's /organiser-onboarding. While organiser sign up is switched off
 * (app_settings.organiser_signup_open) it says so instead.
 */
export default function OrganiserOnboarding() {
  const { refresh, signOut } = useSession();
  const open = useQuery({
    queryKey: ["organiserSignupOpen"],
    queryFn: async () => {
      const { data } = await supabase.rpc("organiser_signup_open");
      return data === true;
    },
  });

  if (open.isPending) return <ActivityIndicator style={{ marginTop: 80 }} color={colors.inkFaint} />;

  if (!open.data) {
    return (
      <Screen bare>
        <View style={{ marginTop: 60 }}>
          <Heading
            title="Organiser accounts open soon."
            lead="You signed in with a @unibocconi.it address, which on Deuce belongs to an association, club or other university body. Organiser accounts are not open yet. Come back soon."
          />
          <Text style={[text.small, { marginBottom: 20 }]}>Playing yourself? Players sign in with their @studbocconi.it address.</Text>
          <Button variant="quiet" label="Log out" onPress={signOut} />
        </View>
      </Screen>
    );
  }

  return (
    <Screen bare>
      <View style={{ marginTop: 24 }}>
        <Heading
          title="Set up your organisation."
          lead="Your @unibocconi.it address is your organisation's. Players will see its name, acronym and bio. You can change all three later."
        />
        <OrganisationForm
          mode="onboarding"
          onSubmit={async (v) => {
            await api("POST", "/organiser/onboarding", v);
            await refresh();
          }}
        />
        <Button variant="quiet" label="Log out" onPress={signOut} />
      </View>
    </Screen>
  );
}
