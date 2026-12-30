// FrontEnd/components/AppearanceSwitch.js
// System / Light / Dark, as a compact segmented control. Saved on the phone.
import React from "react";
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "../context/ThemeContext";
import { RADIUS } from "../theme";

const MODES = [
  { key: "system", label: "System", icon: "phone-portrait-outline" },
  { key: "light",  label: "Light",  icon: "sunny-outline" },
  { key: "dark",   label: "Dark",   icon: "moon-outline" },
];

export default function AppearanceSwitch({ style }) {
  const t = useTheme();
  const C = t.colors;
  return (
    <View style={[styles.row, { backgroundColor: C.card, borderColor: C.border }, style]} accessibilityRole="radiogroup">
      {MODES.map(m => {
        const on = t.appearance === m.key;
        return (
          <TouchableOpacity
            key={m.key}
            style={[styles.btn, on && { backgroundColor: C.primary }]}
            onPress={() => t.setAppearance(m.key)}
            activeOpacity={0.8}
            accessibilityRole="radio"
            accessibilityState={{ selected: on }}
            accessibilityLabel={`${m.label} appearance`}
          >
            <Ionicons name={m.icon} size={15} color={on ? C.onPrimary : C.textSecondary} />
            <Text style={[styles.text, { color: on ? C.onPrimary : C.textSecondary }]}>{m.label}</Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row:  { flexDirection: "row", gap: 6, borderRadius: RADIUS.full, borderWidth: 1, padding: 4 },
  btn:  { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, paddingVertical: 9, borderRadius: RADIUS.full },
  text: { fontSize: 13, fontWeight: "800" },
});
