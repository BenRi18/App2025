// FrontEnd/components/Celebration.js
//
// A short burst of the user's theme colours plus a haptic tap, for the two
// moments that deserve it: an application sent, and a match. It replaces the
// blocking "Applied! 🎉" alert — the user keeps swiping while it plays.
//
// Purely decorative: it never takes touches (pointerEvents="none"), and it
// cleans itself up. Errors still use real alerts, because those need reading.
import React, { useEffect, useRef, useState } from "react";
import { View, Text, Animated, Easing, StyleSheet, Dimensions } from "react-native";
import * as Haptics from "expo-haptics";
import { Ionicons } from "@expo/vector-icons";
import { useThemedColors } from "../context/ThemeContext";
import { RADIUS, SHADOWS } from "../theme";

const PIECES = 18;

/** Fire-and-forget haptic; never throws (simulators and old phones lack it). */
export function celebrateHaptic(kind = "success") {
  const run = kind === "light"
    ? Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)
    : Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  run?.catch?.(() => {});
}

/**
 * @param trigger  change this value (e.g. a counter) to fire a new burst
 * @param message  short line shown in a pill while it plays
 * @param icon     Ionicons name for the pill
 * @param origin   { x, y } burst centre in screen points (default: centre)
 * @param haptic   play the success haptic (default true)
 */
export default function Celebration({ trigger, message, icon = "checkmark-circle", origin, haptic = true }) {
  const C = useThemedColors();
  const [live, setLive] = useState(false);
  const t     = useRef(new Animated.Value(0)).current;
  const pill  = useRef(new Animated.Value(0)).current;
  const seeds = useRef([]);

  useEffect(() => {
    if (!trigger) return;
    // New random spread each time so repeated bursts don't look canned
    seeds.current = Array.from({ length: PIECES }, (_, i) => ({
      angle: (i / PIECES) * Math.PI * 2 + (Math.random() - 0.5) * 0.5,
      dist:  70 + Math.random() * 70,
      size:  6 + Math.random() * 6,
      round: Math.random() > 0.5,
      spin:  (Math.random() - 0.5) * 540,
      color: [C.primary, C.accent, C.sun, C.primaryLight][i % 4],
    }));
    setLive(true);
    if (haptic) celebrateHaptic();
    t.setValue(0);
    pill.setValue(0);
    Animated.parallel([
      Animated.timing(t, { toValue: 1, duration: 900, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
      Animated.sequence([
        Animated.spring(pill, { toValue: 1, friction: 6, tension: 80, useNativeDriver: true }),
        Animated.delay(1400),
        Animated.timing(pill, { toValue: 0, duration: 220, useNativeDriver: true }),
      ]),
    ]).start(() => setLive(false));
  }, [trigger]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!live) return null;

  const { width, height } = Dimensions.get("window");
  const ox = origin?.x ?? width / 2;
  const oy = origin?.y ?? height * 0.42;

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {seeds.current.map((s, i) => (
        <Animated.View
          key={i}
          style={{
            position:        "absolute",
            left:            ox - s.size / 2,
            top:             oy - s.size / 2,
            width:           s.size,
            height:          s.round ? s.size : s.size * 0.5,
            borderRadius:    s.round ? s.size : 2,
            backgroundColor: s.color,
            opacity:         t.interpolate({ inputRange: [0, 0.7, 1], outputRange: [1, 1, 0] }),
            transform: [
              { translateX: t.interpolate({ inputRange: [0, 1], outputRange: [0, Math.cos(s.angle) * s.dist] }) },
              // A little gravity: pieces arc down as they fade
              { translateY: t.interpolate({ inputRange: [0, 1], outputRange: [0, Math.sin(s.angle) * s.dist + 40] }) },
              { rotate:     t.interpolate({ inputRange: [0, 1], outputRange: ["0deg", `${s.spin}deg`] }) },
              { scale:      t.interpolate({ inputRange: [0, 0.2, 1], outputRange: [0.2, 1, 0.8] }) },
            ],
          }}
        />
      ))}

      {message ? (
        <Animated.View
          style={[
            styles.pill,
            { backgroundColor: C.textPrimary, top: oy + 120 },
            {
              opacity: pill,
              transform: [{ translateY: pill.interpolate({ inputRange: [0, 1], outputRange: [12, 0] }) }],
            },
          ]}
        >
          <Ionicons name={icon} size={16} color={C.accent} />
          <Text style={[styles.pillText, { color: C.background }]} numberOfLines={2}>{message}</Text>
        </Animated.View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    position:          "absolute",
    alignSelf:         "center",
    maxWidth:          "86%",
    flexDirection:     "row",
    alignItems:        "center",
    gap:               8,
    borderRadius:      RADIUS.full,
    paddingHorizontal: 16,
    paddingVertical:   10,
    ...SHADOWS.md,
  },
  pillText: { color: "#FFF", fontSize: 13.5, fontWeight: "800", flexShrink: 1 },
});
