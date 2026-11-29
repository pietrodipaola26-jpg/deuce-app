import type { ReactNode } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { colors } from "@/constants/theme";

/**
 * A scrolling page that moves out of the keyboard's way, with its buttons in a
 * footer that rides above the keyboard.
 *
 * `bare` is for screens without a navigation header (sign in, onboarding): the
 * page then keeps clear of the status bar itself, and the keyboard offset is
 * exact because nothing sits above the page.
 */
export function Screen({ children, footer, bare }: { children: ReactNode; footer?: ReactNode; bare?: boolean }) {
  return (
    <SafeAreaView style={styles.safe} edges={bare ? ["top", "bottom"] : ["bottom"]}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          {children}
        </ScrollView>
        {footer ? <SafeAreaView edges={[]} style={styles.footer}>{footer}</SafeAreaView> : null}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.paper },
  content: { padding: 24, paddingBottom: 40 },
  footer: { paddingHorizontal: 24, paddingTop: 8, paddingBottom: 12, gap: 4, backgroundColor: colors.paper },
});
