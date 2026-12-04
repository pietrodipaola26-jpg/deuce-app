import { router } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { Image, Pressable, StyleSheet, useWindowDimensions, View, type LayoutChangeEvent } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";

import { ArrowRightIcon } from "@/components/icons";
import { Text } from "@/components/text";
import { colors } from "@/constants/theme";

/**
 * THE LANDING, before anyone signs in: the sentence that says what Deuce is,
 * with the sport rolling through tennis, padel, doubles and singles, then the
 * two ways in. Both go to the same email screen: signing up and logging in
 * are one step on Deuce, but people look for the word they mean.
 *
 * Everything arrives in under two seconds, then only the word keeps moving.
 * With Reduce Motion on, the page is simply there.
 */
const WORDS = ["tennis", "padel", "doubles", "singles"];
const LIFT = Easing.bezier(0.2, 0.85, 0.2, 1);
const ROLL = Easing.bezier(0.7, 0, 0.2, 1);
const RISE = Easing.bezier(0.2, 0.8, 0.2, 1);

export default function Welcome() {
  const { width, height } = useWindowDimensions();
  const still = useReducedMotion();

  // The headline is 64 points on a 402-point phone, smaller on smaller ones.
  const size = Math.round(Math.min(64, width * 0.159, height * 0.073));
  const line = Math.round(size * 0.97);
  const slot = line + Math.round(size * 0.47); // a gap between words, so no letter peeks in mid-roll

  const [widths, setWidths] = useState<number[] | null>(null);
  const measured = useRef<number[]>([]);
  function measure(i: number, e: LayoutChangeEvent) {
    measured.current[i] = Math.ceil(e.nativeEvent.layout.width);
    if (WORDS.every((_, j) => measured.current[j])) setWidths([...measured.current]);
  }
  const pad = Math.round(size * 0.19); // the highlight's room either side of the word

  return (
    <SafeAreaView style={styles.page} edges={["top", "bottom"]}>
      {/* Each word measured once, out of sight, so the highlight can fit it exactly. */}
      <View style={styles.measure} pointerEvents="none" importantForAccessibility="no-hide-descendants">
        {WORDS.map((w, i) => (
          <Text key={w} style={[styles.h1, { fontSize: size, lineHeight: line }]} onLayout={(e) => measure(i, e)}>
            {w}
          </Text>
        ))}
      </View>

      <Appear delay={50} still={still} fade>
        <View style={styles.brand}>
          <Image source={require("../../assets/images/icon.png")} style={styles.logo} accessibilityIgnoresInvertColors />
          <Text style={styles.brandName}>Deuce</Text>
        </View>
      </Appear>

      <View
        style={styles.headline}
        accessible
        accessibilityRole="header"
        accessibilityLabel="Find someone to play tennis, padel, doubles or singles with."
      >
        {["Find", "someone", "to play", null, "with."].map((words, i) => (
          <Line key={i} index={i} height={line} still={still}>
            {words ? (
              <Text style={[styles.h1, { fontSize: size, lineHeight: line }]}>{words}</Text>
            ) : (
              <Word size={size} line={line} slot={slot} pad={pad} widths={widths} still={still} />
            )}
          </Line>
        ))}
      </View>

      <Appear delay={1000} still={still}>
        <Text style={styles.sub}>
          At <Text style={styles.subStrong}>your level</Text>, with other Bocconi students. Join a game in one tap, or
          post your own.
        </Text>
      </Appear>

      <Appear delay={1150} still={still}>
        <View style={styles.steps}>
          {["Pick your level", "Find a game", "Play"].map((s, i) => (
            <View key={s} style={styles.step}>
              <Text style={styles.stepNumber}>0{i + 1}</Text>
              <Text style={styles.stepText}>{s}</Text>
            </View>
          ))}
        </View>
      </Appear>

      <View style={{ flex: 1 }} />

      <Appear delay={1350} still={still}>
        <Pressable
          accessibilityRole="button"
          onPress={() => router.push("/sign-in")}
          style={({ pressed }) => [styles.create, pressed && { opacity: 0.85 }]}
        >
          <Text style={styles.createText}>Create an account</Text>
          <Nudge still={still}>
            <View style={styles.arrow}>
              <ArrowRightIcon size={18} color={colors.ink} />
            </View>
          </Nudge>
        </Pressable>
      </Appear>
      <Appear delay={1450} still={still}>
        <Pressable
          accessibilityRole="button"
          onPress={() => router.push("/sign-in")}
          style={({ pressed }) => [styles.login, pressed && { opacity: 0.7 }]}
        >
          <Text style={styles.loginText}>Log in</Text>
        </Pressable>
      </Appear>
      <Appear delay={1700} still={still} fade>
        <Text style={styles.fine}>With your Bocconi email. We send a code, never a password.</Text>
      </Appear>
    </SafeAreaView>
  );
}

/** A headline line that slides up into view from behind its own edge. */
function Line({ index, height, still, children }: { index: number; height: number; still: boolean; children: React.ReactNode }) {
  const y = useSharedValue(still ? 0 : height * 1.05);
  useEffect(() => {
    if (!still) y.value = withDelay(150 + index * 80, withTiming(0, { duration: 850, easing: LIFT }));
  }, [still, index, y]);
  const style = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }] }));
  return (
    <View style={[styles.line, { height }]}>
      <Animated.View style={style}>{children}</Animated.View>
    </View>
  );
}

/** The rolling sport on its acid-green highlight, which widens and narrows to fit each word. */
function Word({
  size,
  line,
  slot,
  pad,
  widths,
  still,
}: {
  size: number;
  line: number;
  slot: number;
  pad: number;
  widths: number[] | null;
  still: boolean;
}) {
  const sweep = useSharedValue(still ? 1 : 0);
  const shift = useSharedValue(0);
  const width = useSharedValue(0);

  useEffect(() => {
    if (!still) sweep.value = withDelay(850, withTiming(1, { duration: 600, easing: Easing.bezier(0.6, 0, 0.2, 1) }));
  }, [still, sweep]);

  useEffect(() => {
    if (!widths) return;
    const w = widths.map((x) => x + pad * 2);
    width.value = w[0];
    if (still) return;
    // Hold each word 2.1 s, roll for 0.4 s; the fifth slot is tennis again, so the loop has no seam.
    const step = (i: number) => withDelay(2100, withTiming(-slot * i, { duration: 400, easing: ROLL }));
    const fit = (i: number) => withDelay(2100, withTiming(w[i % 4], { duration: 400, easing: ROLL }));
    shift.value = withDelay(
      300,
      withRepeat(withSequence(step(1), step(2), step(3), step(4), withTiming(0, { duration: 0 })), -1),
    );
    width.value = withDelay(300, withRepeat(withSequence(fit(1), fit(2), fit(3), fit(4)), -1));
  }, [widths, still, slot, pad, shift, width]);

  const box = useAnimatedStyle(() => (width.value ? { width: width.value } : {}));
  const highlight = useAnimatedStyle(() => ({ transform: [{ scaleX: sweep.value }] }));
  const roll = useAnimatedStyle(() => ({ transform: [{ translateY: shift.value }] }));

  return (
    <Animated.View style={[styles.word, { height: line, marginLeft: -pad, borderRadius: size * 0.22 }, box]}>
      <Animated.View
        style={[
          styles.highlight,
          { top: size * 0.06, bottom: size * 0.03, borderRadius: size * 0.22, transformOrigin: "left center" },
          highlight,
        ]}
      />
      <Animated.View style={[{ paddingLeft: pad }, roll]}>
        {[...WORDS, WORDS[0]].map((w, i) => (
          <Text key={i} style={[styles.h1, { fontSize: size, lineHeight: line, height: line, marginBottom: slot - line }]}>
            {w}
          </Text>
        ))}
      </Animated.View>
    </Animated.View>
  );
}

/** Rises into place (or only fades in) after `delay` milliseconds. */
function Appear({ delay, still, fade, children }: { delay: number; still: boolean; fade?: boolean; children: React.ReactNode }) {
  const t = useSharedValue(still ? 1 : 0);
  useEffect(() => {
    if (!still) t.value = withDelay(delay, withTiming(1, { duration: 800, easing: fade ? Easing.out(Easing.quad) : RISE }));
  }, [still, delay, fade, t]);
  const style = useAnimatedStyle(() => ({
    opacity: t.value,
    transform: fade ? [] : [{ translateY: (1 - t.value) * 16 }],
  }));
  return <Animated.View style={style}>{children}</Animated.View>;
}

/** The arrow's small push to the right every few seconds, as if to say "this way". */
function Nudge({ still, children }: { still: boolean; children: React.ReactNode }) {
  const x = useSharedValue(0);
  useEffect(() => {
    if (still) return;
    x.value = withDelay(
      2600,
      withRepeat(
        withSequence(
          withTiming(0, { duration: 1560 }),
          withTiming(4, { duration: 260 }),
          withTiming(0, { duration: 260 }),
          withTiming(3, { duration: 210 }),
          withTiming(0, { duration: 310 }),
        ),
        -1,
      ),
    );
  }, [still, x]);
  const style = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));
  return <Animated.View style={style}>{children}</Animated.View>;
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.paper, paddingHorizontal: 24, paddingBottom: 12 },
  measure: { position: "absolute", left: -1000, top: 0, opacity: 0, alignItems: "flex-start" },
  brand: { flexDirection: "row", alignItems: "center", gap: 9, marginTop: 14 },
  logo: { width: 34, height: 34, borderRadius: 10 },
  brandName: { fontFamily: "display", fontSize: 22, fontWeight: "800", letterSpacing: -0.9, color: colors.ink },
  headline: { marginTop: "9%" },
  line: { overflow: "hidden", marginLeft: -14, paddingLeft: 14, flexDirection: "row" },
  h1: { fontFamily: "display", fontWeight: "800", letterSpacing: -3.2, color: colors.ink },
  word: { overflow: "hidden" },
  highlight: { position: "absolute", left: 0, right: 0, backgroundColor: colors.court },
  sub: { marginTop: 26, marginRight: 16, fontSize: 17, lineHeight: 25, fontWeight: "500", color: colors.inkSoft },
  subStrong: { fontWeight: "700", color: colors.ink },
  steps: { flexDirection: "row", gap: 12, marginTop: 24, paddingTop: 12, borderTopWidth: 1.5, borderTopColor: colors.ink },
  step: { flex: 1, gap: 3 },
  stepNumber: { fontFamily: "display", fontSize: 12, fontWeight: "800", color: colors.muted },
  stepText: { fontSize: 13, lineHeight: 17, fontWeight: "600", color: colors.ink },
  create: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    height: 58,
    borderRadius: 999,
    backgroundColor: colors.band,
    paddingLeft: 26,
    paddingRight: 7,
  },
  createText: { fontSize: 17, fontWeight: "700", color: colors.onBand },
  arrow: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.court, alignItems: "center", justifyContent: "center" },
  login: {
    height: 58,
    borderRadius: 999,
    borderWidth: 1.5,
    borderColor: colors.edge,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 10,
  },
  loginText: { fontSize: 17, fontWeight: "700", color: colors.ink },
  fine: { marginTop: 14, textAlign: "center", fontSize: 12, fontWeight: "500", color: colors.inkFaint },
});
