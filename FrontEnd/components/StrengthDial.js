// FrontEnd/components/StrengthDial.js
//
// Profile strength as a ring of ticks rather than a progress bar: it reads at
// a glance, sits comfortably beside a greeting, and each tick is one small
// thing the user can still do — which is the point of showing it.
//
// Ticks are plain Views placed on a circle, so there's no SVG dependency and
// nothing to break on either platform.
import React, { useEffect, useRef } from "react";
import { View, Text, Animated, StyleSheet } from "react-native";
import { useThemedColors } from "../context/ThemeContext";

/**
 * @param value  0..1
 * @param size   outer diameter
 * @param ticks  number of segments around the ring
 */
export default function StrengthDial({ value = 0, size = 52, ticks = 20, label }) {
  const C = useThemedColors();
  const pct = Math.round(Math.max(0, Math.min(1, value)) * 100);
  const lit = Math.round((pct / 100) * ticks);

  // A short count-up the first time it appears, so it feels earned
  const grow = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(grow, { toValue: 1, duration: 600, useNativeDriver: true }).start();
  }, [grow]);

  const r       = size / 2 - 3;
  const tickLen = Math.max(5, size * 0.13);
  const tickW   = Math.max(2.5, size * 0.055);

  return (
    <Animated.View
      style={{ width: size, height: size, opacity: grow, transform: [{ scale: grow.interpolate({ inputRange: [0, 1], outputRange: [0.85, 1] }) }] }}
      accessible
      accessibilityLabel={`Profile ${pct} percent complete`}
    >
      {Array.from({ length: ticks }).map((_, i) => {
        const angle = (i / ticks) * 2 * Math.PI - Math.PI / 2;
        const cx = size / 2 + Math.cos(angle) * (r - tickLen / 2);
        const cy = size / 2 + Math.sin(angle) * (r - tickLen / 2);
        return (
          <View
            key={i}
            style={{
              position:        "absolute",
              width:           tickW,
              height:          tickLen,
              borderRadius:    tickW,
              left:            cx - tickW / 2,
              top:             cy - tickLen / 2,
              backgroundColor: i < lit ? (pct === 100 ? C.success : C.primary) : C.border,
              transform:       [{ rotate: `${(i / ticks) * 360}deg` }],
            }}
          />
        );
      })}
      <View style={[StyleSheet.absoluteFill, styles.center]}>
        <Text style={[styles.pct, { color: C.textPrimary, fontSize: size * 0.27 }]}>{pct}</Text>
        {label ? <Text style={[styles.label, { color: C.textMuted }]}>{label}</Text> : null}
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: "center", justifyContent: "center" },
  pct:    { fontWeight: "900", letterSpacing: -0.5 },
  label:  { fontSize: 8, fontWeight: "800", letterSpacing: 0.8, marginTop: -2 },
});
