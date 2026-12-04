import { useState } from "react";
import { StyleSheet, View } from "react-native";
import Svg, { Circle, Path } from "react-native-svg";

import { CheckIcon } from "@/components/icons";
import { Screen } from "@/components/screen";
import { Text } from "@/components/text";
import { Button, text } from "@/components/ui";
import { colors } from "@/constants/theme";
import { useSession } from "@/lib/session";

/**
 * Signed in, but Deuce could not be reached to say who this is: no connection,
 * or the server is having a bad moment. Nothing is signed out. There is no
 * automatic retry, so the page does not promise one.
 */
export default function Unreachable() {
  const { retry } = useSession();
  const [pending, setPending] = useState(false);

  async function again() {
    setPending(true);
    try {
      await retry();
    } finally {
      setPending(false);
    }
  }

  return (
    <Screen bare footer={<Button variant="ink" label="Try again" onPress={again} pending={pending} />}>
      <View style={styles.night} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <Svg width="100%" height="100%" viewBox="0 0 362 300" preserveAspectRatio="xMidYMid slice" style={StyleSheet.absoluteFill}>
          <Path d="M30 70H332M30 230H332M181 30V270" stroke="#1F3A2E" strokeWidth={3} fill="none" />
          <Path d="M60 150H302" stroke={colors.bandLine} strokeWidth={2} strokeDasharray="6 8" />
          <Circle cx={181} cy={150} r={44} fill="none" stroke={colors.bandLine} strokeWidth={2} />
          <Circle cx={181} cy={150} r={74} fill="none" stroke="#1F3A2E" strokeWidth={2} />
          <Circle cx={181} cy={150} r={18} fill={colors.court} />
          <Path d="M150 119l62 62" stroke={colors.band} strokeWidth={10} strokeLinecap="round" />
          <Path d="M150 119l62 62" stroke={colors.clay} strokeWidth={4} strokeLinecap="round" />
        </Svg>
        <View style={styles.tag}>
          <Text style={styles.tagText}>No connection</Text>
        </View>
      </View>

      <Text style={text.h1} accessibilityRole="header">
        The net is down,{"\n"}not you.
      </Text>
      <Text style={[text.body, styles.lead]}>
        We could not reach Deuce. Check your connection and try again. You are still signed in, and nothing you did was
        lost.
      </Text>
      <View style={styles.pill}>
        <CheckIcon size={18} color={colors.courtText} />
        <Text style={styles.pillText}>Still signed in</Text>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  night: {
    height: 300,
    borderRadius: 32,
    backgroundColor: colors.band,
    overflow: "hidden",
    marginTop: 40,
    marginBottom: 30,
  },
  tag: {
    position: "absolute",
    left: 20,
    top: 20,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: colors.clay,
  },
  tagText: { fontSize: 13, fontWeight: "700", color: colors.surface },
  lead: { marginTop: 12 },
  pill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    alignSelf: "flex-start",
    marginTop: 18,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 16,
    backgroundColor: colors.courtWash,
  },
  pillText: { fontSize: 14, fontWeight: "600", color: colors.courtText },
});
