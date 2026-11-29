import { createContext, useContext, type ComponentProps } from "react";
import { StyleSheet, Text as NativeText, TextInput as NativeTextInput, type TextProps, type TextStyle } from "react-native";

import { face, type Family } from "@/constants/fonts";

/**
 * Text in the website's typefaces. Use these, never React Native's own Text and
 * TextInput. Text nested in other text keeps the outer family and weight unless
 * it sets its own.
 */
const Outer = createContext<{ family: Family; weight: string } | null>(null);

export function Text({ style, ...props }: TextProps) {
  const outer = useContext(Outer);
  const flat: TextStyle = StyleSheet.flatten(style) ?? {};
  const own = {
    family: flat.fontFamily === "display" ? ("display" as const) : (outer?.family ?? "text"),
    weight: String(flat.fontWeight ?? outer?.weight ?? "400"),
  };
  return (
    <Outer.Provider value={own}>
      <NativeText {...props} style={[style, { fontFamily: face(own.family, own.weight), fontWeight: undefined }]} />
    </Outer.Provider>
  );
}

export function TextInput({ style, ...props }: ComponentProps<typeof NativeTextInput>) {
  const flat: TextStyle = StyleSheet.flatten(style) ?? {};
  return (
    <NativeTextInput
      {...props}
      style={[style, { fontFamily: face("text", flat.fontWeight), fontWeight: undefined }]}
    />
  );
}
