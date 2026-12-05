import { router } from "expo-router";
import { Pressable } from "react-native";

import { Text } from "@/components/text";
import { colors } from "@/constants/theme";

/**
 * "Cancel" at the top left of a sheet that only closes once saved (posting a
 * game, editing your profile, creating an event). A swipe down closes it on an
 * iPhone, but not with a mouse on a Mac or for anyone who does not know the
 * swipe, and the first TestFlight build left them stuck in the sheet.
 */
export function SheetCancel() {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Cancel"
      onPress={() => router.back()}
      hitSlop={12}
    >
      <Text style={{ fontWeight: "600", fontSize: 17, color: colors.ink }}>Cancel</Text>
    </Pressable>
  );
}
