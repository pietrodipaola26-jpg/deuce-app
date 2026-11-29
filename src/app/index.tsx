import { useQuery } from "@tanstack/react-query";
import { StyleSheet, Text, View } from "react-native";

import { colors } from "@/constants/theme";
import { env } from "@/lib/env";

/**
 * A placeholder first screen. It only proves the app can reach the website's
 * API, by calling /api/health. Sign in, onboarding and the games feed replace
 * it next (see CLAUDE.md, "Order of work").
 */
export default function Index() {
  const health = useQuery({
    queryKey: ["health"],
    queryFn: async () => {
      const response = await fetch(`${env.EXPO_PUBLIC_API_URL}/api/health`);
      if (!response.ok) throw new Error(String(response.status));
      return true;
    },
  });

  return (
    <View style={styles.page}>
      <Text style={styles.title}>Deuce</Text>
      <Text style={styles.line}>Tennis and padel at Bocconi.</Text>
      <Text style={styles.status}>
        {health.isPending ? "Connecting…" : health.isSuccess ? "Connected to Deuce." : "Cannot reach Deuce."}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, alignItems: "center", justifyContent: "center", gap: 8, padding: 24, backgroundColor: colors.paper },
  title: { fontSize: 40, fontWeight: "800", color: colors.ink },
  line: { fontSize: 17, color: colors.inkSoft },
  status: { marginTop: 16, fontSize: 15, color: colors.courtText },
});
