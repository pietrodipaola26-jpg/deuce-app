import { ActivityIndicator } from "react-native";

import { OrganisationForm } from "@/components/organisation-form";
import { Screen } from "@/components/screen";
import { colors } from "@/constants/theme";
import { useMyOrganisation, useOrganiserAction } from "@/lib/organiser";
import { useSession } from "@/lib/session";

/** The organisation's name, acronym and bio, the website's /organiser/profile. */
export default function OrganiserProfile() {
  const { profile } = useSession();
  const org = useMyOrganisation(profile?.id);
  const action = useOrganiserAction();
  if (org.isPending) return <ActivityIndicator style={{ marginTop: 60 }} color={colors.inkFaint} />;
  return (
    <Screen>
      <OrganisationForm
        mode="edit"
        initial={org.data ? { name: org.data.name, acronym: org.data.acronym, bio: org.data.bio } : undefined}
        onSubmit={async (v) => {
          await action.mutateAsync({ method: "PATCH", path: "/organiser", body: { name: v.name, acronym: v.acronym, bio: v.bio } });
          return "Saved.";
        }}
      />
    </Screen>
  );
}
