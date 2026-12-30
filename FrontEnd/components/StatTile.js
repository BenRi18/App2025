// FrontEnd/components/StatTile.js
// A small number with a label under it. Used in rows of three.
import React from "react";
import { View, Text, StyleSheet, TouchableOpacity } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useThemedColors } from "../context/ThemeContext";
import { RADIUS } from "../theme";

/**
 * @param tone  "primary" | "accent" | "success" — which theme colour tints it
 */
export default function StatTile({ icon, value, label, tone = "primary", onPress }) {
  const C = useThemedColors();
  const fg = tone === "accent" ? C.accentText : tone === "success" ? C.success : C.primary;
  const bg = tone === "accent" ? C.accentLight : tone === "success" ? C.successLight : C.primaryLight;
  const Wrap = onPress ? TouchableOpacity : View;

  return (
    <Wrap
      style={[styles.tile, { backgroundColor: C.card, borderColor: C.border }]}
      {...(onPress ? { onPress, activeOpacity: 0.8, accessibilityRole: "button" } : null)}
    >
      <View style={[styles.icon, { backgroundColor: bg }]}>
        <Ionicons name={icon} size={13} color={fg} />
      </View>
      <View style={{ flexShrink: 1 }}>
        <Text style={[styles.value, { color: C.textPrimary }]}>{value ?? "–"}</Text>
        <Text style={[styles.label, { color: C.textMuted }]} numberOfLines={1}>{label}</Text>
      </View>
    </Wrap>
  );
}

const styles = StyleSheet.create({
  tile: {
    flex:              1,
    flexDirection:     "row",
    alignItems:        "center",
    gap:               8,
    borderWidth:       1,
    borderRadius:      RADIUS.md,
    paddingVertical:   8,
    paddingHorizontal: 10,
  },
  icon:  { width: 26, height: 26, borderRadius: 13, alignItems: "center", justifyContent: "center" },
  value: { fontSize: 16, fontWeight: "900", letterSpacing: -0.3, lineHeight: 19 },
  label: { fontSize: 10.5, fontWeight: "700" },
});
