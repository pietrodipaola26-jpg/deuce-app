import { Archivo_500Medium } from "@expo-google-fonts/archivo/500Medium";
import { Archivo_600SemiBold } from "@expo-google-fonts/archivo/600SemiBold";
import { Archivo_700Bold } from "@expo-google-fonts/archivo/700Bold";
import { Archivo_800ExtraBold } from "@expo-google-fonts/archivo/800ExtraBold";
import { Figtree_400Regular } from "@expo-google-fonts/figtree/400Regular";
import { Figtree_500Medium } from "@expo-google-fonts/figtree/500Medium";
import { Figtree_600SemiBold } from "@expo-google-fonts/figtree/600SemiBold";
import { Figtree_700Bold } from "@expo-google-fonts/figtree/700Bold";
import { Figtree_800ExtraBold } from "@expo-google-fonts/figtree/800ExtraBold";

/**
 * The website's two typefaces: Archivo for headings and numbers, Figtree for
 * text. A custom font needs one family per weight, so `face` turns a weight
 * into the family to use. In a style, write `fontFamily: "display"` for Archivo
 * and the usual fontWeight; the app's Text does the rest.
 */
export const fontFiles = {
  Archivo_500Medium,
  Archivo_600SemiBold,
  Archivo_700Bold,
  Archivo_800ExtraBold,
  Figtree_400Regular,
  Figtree_500Medium,
  Figtree_600SemiBold,
  Figtree_700Bold,
  Figtree_800ExtraBold,
};

export type Family = "text" | "display";

const NAMES: Record<string, string> = { 400: "Regular", 500: "Medium", 600: "SemiBold", 700: "Bold", 800: "ExtraBold" };

export function face(family: Family, weight: string | number = "400"): string {
  let w = weight === "bold" ? 700 : weight === "normal" ? 400 : Number(weight) || 400;
  w = Math.min(800, Math.max(family === "display" ? 500 : 400, w));
  return `${family === "display" ? "Archivo" : "Figtree"}_${w}${NAMES[w]}`;
}
