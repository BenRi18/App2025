// FrontEnd/components/Skeleton.js
//
// Shimmer placeholders shaped like the content that's coming, so loading
// reads as "almost here" rather than a spinner in an empty screen.
//
// One looping animation drives every block on screen (via context), so a
// list of twelve skeleton rows pulses together instead of in twelve phases.
import React, { createContext, useContext, useEffect, useRef } from "react";
import { View, Animated, StyleSheet, Easing } from "react-native";
import { useThemedColors } from "../context/ThemeContext";
import { SPACING, RADIUS } from "../theme";

const Pulse = createContext(null);

/** Wrap a group of skeleton blocks so they share one animation. */
export function SkeletonGroup({ children, style }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(v, { toValue: 1, duration: 750, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
        Animated.timing(v, { toValue: 0, duration: 750, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [v]);
  return (
    <Pulse.Provider value={v}>
      <View style={style} accessibilityLabel="Loading" accessibilityRole="progressbar">{children}</View>
    </Pulse.Provider>
  );
}

/** A single block. Use width/height/radius to match the real content. */
export function Bone({ width = "100%", height = 12, radius = 6, style }) {
  const C = useThemedColors();
  const v = useContext(Pulse);
  const opacity = v ? v.interpolate({ inputRange: [0, 1], outputRange: [0.45, 1] }) : 0.7;
  return (
    <Animated.View
      style={[{ width, height, borderRadius: radius, backgroundColor: C.primaryLight, opacity }, style]}
    />
  );
}

/** The swipe deck while the first feed loads — a card-shaped placeholder. */
export function SkeletonJobCard({ height = 420 }) {
  const C = useThemedColors();
  return (
    <SkeletonGroup style={[styles.card, { height, backgroundColor: C.card, borderColor: C.border }]}>
      <Bone height={150} radius={0} />
      <View style={styles.cardBody}>
        <View style={styles.row}>
          <Bone width={46} height={46} radius={RADIUS.md} />
          <View style={{ flex: 1, gap: 8 }}>
            <Bone width="60%" height={14} />
            <Bone width="35%" height={10} />
          </View>
        </View>
        <View style={styles.row}>
          <Bone width={86} height={26} radius={RADIUS.full} />
          <Bone width={64} height={26} radius={RADIUS.full} />
          <Bone width={96} height={26} radius={RADIUS.full} />
        </View>
        <Bone height={10} />
        <Bone height={10} />
        <Bone width="80%" height={10} />
      </View>
    </SkeletonGroup>
  );
}

/** Rows for list screens (applications, messages). */
export function SkeletonRows({ count = 6, avatar = "square" }) {
  const C = useThemedColors();
  return (
    <SkeletonGroup style={{ padding: SPACING.md, gap: SPACING.sm }}>
      {Array.from({ length: count }).map((_, i) => (
        <View key={i} style={[styles.rowCard, { backgroundColor: C.card, borderColor: C.border }]}>
          <Bone width={44} height={44} radius={avatar === "round" ? 22 : RADIUS.md} />
          <View style={{ flex: 1, gap: 8 }}>
            <Bone width={`${55 + ((i * 17) % 30)}%`} height={13} />
            <Bone width={`${30 + ((i * 11) % 25)}%`} height={10} />
          </View>
        </View>
      ))}
    </SkeletonGroup>
  );
}

const styles = StyleSheet.create({
  card: {
    marginHorizontal: SPACING.md,
    marginTop:        16,
    borderRadius:     RADIUS.xl,
    borderWidth:      1,
    overflow:         "hidden",
  },
  cardBody: { padding: SPACING.lg, gap: SPACING.md },
  row:      { flexDirection: "row", alignItems: "center", gap: 10 },
  rowCard: {
    flexDirection: "row",
    alignItems:    "center",
    gap:           12,
    padding:       SPACING.md,
    borderRadius:  RADIUS.lg,
    borderWidth:   1,
  },
});
