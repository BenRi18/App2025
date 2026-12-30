// FrontEnd/components/LanguagePicker.js
//
// Pick languages as chips, with "Other" for anything not listed. Used for
// what a seeker speaks (Edit Profile) and what a job needs (job form), so
// both sides use the same names. The server's matcher (BackEnd/utils/
// fitSignals.js) also normalises spellings, so "Español" and "Spanish" meet.
import React, { useMemo, useState } from "react";
import { View, Text, TextInput, TouchableOpacity, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useThemedColors } from "../context/ThemeContext";
import { SPACING, RADIUS } from "../theme";

// The languages that come up most in a tourist economy, most common first
export const COMMON_LANGUAGES = [
  "English", "Spanish", "German", "French", "Italian", "Portuguese",
  "Dutch", "Swedish", "Norwegian", "Danish", "Polish", "Russian",
  "Romanian", "Arabic", "Chinese", "Catalan",
];

const MAX = 10;

/**
 * @param value     array of language names
 * @param onChange  (next array) => void
 */
export default function LanguagePicker({ value = [], onChange }) {
  const C = useThemedColors();
  const styles = useMemo(() => makeStyles(C), [C]);
  const [adding, setAdding] = useState(false);
  const [draft, setDraft]   = useState("");

  const chosen = Array.isArray(value) ? value : [];
  const has = (l) => chosen.some(x => x.toLowerCase() === l.toLowerCase());
  const toggle = (l) => onChange(has(l) ? chosen.filter(x => x.toLowerCase() !== l.toLowerCase()) : [...chosen, l].slice(0, MAX));
  // Anything the user added that isn't in the common list still shows as a chip
  const extras = chosen.filter(l => !COMMON_LANGUAGES.some(c => c.toLowerCase() === l.toLowerCase()));

  const addDraft = () => {
    const l = draft.trim().replace(/\s+/g, " ").slice(0, 40);
    if (l && !has(l)) onChange([...chosen, l[0].toUpperCase() + l.slice(1)].slice(0, MAX));
    setDraft("");
    setAdding(false);
  };

  return (
    <View>
      <View style={styles.row}>
        {[...COMMON_LANGUAGES, ...extras].map(l => {
          const on = has(l);
          return (
            <TouchableOpacity
              key={l}
              style={[styles.chip, on && styles.chipOn]}
              onPress={() => toggle(l)}
              activeOpacity={0.8}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: on }}
            >
              {on ? <Ionicons name="checkmark" size={13} color={C.primary} /> : null}
              <Text style={[styles.chipText, on && styles.chipTextOn]}>{l}</Text>
            </TouchableOpacity>
          );
        })}
        {adding ? (
          <View style={[styles.chip, styles.inputChip]}>
            <TextInput
              style={styles.input}
              value={draft}
              onChangeText={setDraft}
              placeholder="Language"
              placeholderTextColor={C.textMuted}
              autoFocus
              onSubmitEditing={addDraft}
              onBlur={addDraft}
              returnKeyType="done"
              maxLength={40}
              keyboardAppearance={C.dark ? "dark" : "light"}
            />
          </View>
        ) : (
          <TouchableOpacity style={[styles.chip, styles.addChip]} onPress={() => setAdding(true)} activeOpacity={0.8}>
            <Ionicons name="add" size={14} color={C.textSecondary} />
            <Text style={styles.chipText}>Other</Text>
          </TouchableOpacity>
        )}
      </View>
      {chosen.length >= MAX ? <Text style={styles.max}>Up to {MAX} languages.</Text> : null}
    </View>
  );
}

const makeStyles = (C) => StyleSheet.create({
  row:  { flexDirection: "row", flexWrap: "wrap", gap: SPACING.sm },
  chip: {
    flexDirection: "row", alignItems: "center", gap: 4,
    paddingHorizontal: 12, paddingVertical: 7,
    borderRadius: RADIUS.full, borderWidth: 1.5,
    borderColor: C.border, backgroundColor: C.card,
  },
  chipOn:     { borderColor: C.primary, backgroundColor: C.primaryLight },
  chipText:   { fontSize: 13, fontWeight: "600", color: C.textSecondary },
  chipTextOn: { color: C.primary, fontWeight: "800" },
  addChip:    { borderStyle: "dashed" },
  inputChip:  { paddingVertical: 2, minWidth: 110 },
  input:      { fontSize: 13, color: C.textPrimary, paddingVertical: 5, minWidth: 90 },
  max:        { fontSize: 12, color: C.textMuted, marginTop: SPACING.sm },
});
