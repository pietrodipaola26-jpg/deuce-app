import { StyleSheet, View } from "react-native";

import { Text } from "@/components/text";
import { colors } from "@/constants/theme";

/** The four surfaces, named and coloured as on the website (lib/game/surface.ts). */
const SURFACES: Record<string, { name: string; swatch: string }> = {
  clay: { name: "Clay", swatch: "#c25e3a" },
  hard: { name: "Hard", swatch: "#5b7a99" },
  padel: { name: "Turf", swatch: "#0d8d88" },
  grass: { name: "Grass", swatch: "#3f7f3b" },
};

export const surfaceLabel = (surface: string) => SURFACES[surface]?.name ?? surface;

/** A dot plus the name. The dot is scannable; the name is never set in its colour. */
export function SurfaceMark({ surface }: { surface: string }) {
  return (
    <View style={styles.row}>
      <View style={[styles.dot, { backgroundColor: SURFACES[surface]?.swatch ?? colors.edge }]} />
      <Text style={styles.name}>{surfaceLabel(surface)}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 6 },
  dot: { width: 9, height: 9, borderRadius: 5 },
  name: { fontSize: 14, color: colors.inkSoft },
});
