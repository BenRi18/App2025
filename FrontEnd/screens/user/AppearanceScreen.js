// FrontEnd/screens/user/AppearanceScreen.js
//
// Theme and profile backdrop.
//
// The default theme isn't a colour anyone picked — it's the one their quiz
// earned, via their dominant trait. That's the whole idea: the app arrives
// already personalised, and this screen only exists for people who want to
// overrule it.
import React, { useContext, useState, useMemo } from "react";
import {
  View, Text, ScrollView, TouchableOpacity, StyleSheet,
  ActivityIndicator, Alert,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { AuthContext } from "../../context/AuthContext";
import { useTheme, useThemedColors } from "../../context/ThemeContext";
import { api } from "../../services/api";
import { describeError } from "../../utils/errors";
import TraitBloom, { dominantTrait, traitArchetype } from "../../components/TraitBloom";
import JobBackdrop from "../../components/JobBackdrop";
import { BACKDROPS, BACKDROP_CATEGORIES } from "../../constants/backdrops";
import { THEME_LIST, themeKeyForTrait, paletteFor } from "../../constants/themes";
import { COLORS as BASE_COLORS } from "../../theme";
import { COLORS, SPACING, RADIUS } from "../../theme";

export default function AppearanceScreen({ navigation }) {
  const COLORS = useThemedColors();
  const styles = useMemo(() => makeStyles(COLORS), [COLORS]);
  const { user, setUser } = useContext(AuthContext);
  const live = useTheme();

  const dominant  = dominantTrait(user?.traits);
  const earnedKey = themeKeyForTrait(dominant);
  const archetype = traitArchetype(user?.traits);

  // null = "follow my traits". Stored as an absent `theme` on the server.
  const [themeKey, setThemeKey] = useState(user?.theme ?? null);
  const [backdrop, setBackdrop] = useState(user?.profile_backdrop ?? null);
  const [saving,   setSaving]   = useState(false);

  const activeKey = themeKey ?? earnedKey;
  // The previewed theme in the current light/dark mode, so the preview card
  // shows what the app will actually look like
  const previewTheme = THEME_LIST.find((t) => t.key === activeKey) ?? live;
  const preview      = useMemo(() => paletteFor(previewTheme, BASE_COLORS, live.dark), [previewTheme, live.dark]);

  const save = async () => {
    setSaving(true);
    try {
      const res = await api.put("/auth/me", {
        // Sending an empty string clears the field server-side, which is how
        // "follow my traits" is expressed — there's no separate flag.
        theme:            themeKey ?? "",
        profile_backdrop: backdrop ?? "",
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error ?? "Could not save");
      }
      const me = await api.get("/auth/me");
      if (me.ok) setUser(await me.json());
      navigation.goBack();
    } catch (err) {
      Alert.alert("Couldn't save", describeError(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={["top", "bottom"]}>
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
          accessibilityLabel="Go back"
        >
          <Ionicons name="chevron-back" size={26} color={COLORS.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Appearance</Text>
        <View style={{ width: 26 }} />
      </View>

      <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
        {/* ── Live preview ──────────────────────────────────────────────── */}
        <View style={[styles.preview, { backgroundColor: preview.primaryLight }]}>
          <TraitBloom traits={user?.traits} size={88} />
          <Text style={[styles.previewName, { color: preview.primaryDark }]}>
            {user?.name ?? "You"}
          </Text>
          {archetype && (
            <Text style={[styles.previewArch, { color: preview.primary }]}>
              {archetype.name}
            </Text>
          )}
          <View style={styles.chipRow}>
            <View style={[styles.chip, { backgroundColor: preview.primary }]}>
              <Text style={[styles.chipTxt, { color: preview.onPrimary }]}>Apply</Text>
            </View>
            <View style={[styles.chip, { backgroundColor: preview.accent }]}>
              <Text style={[styles.chipTxt, { color: preview.onAccent }]}>Match</Text>
            </View>
          </View>
        </View>

        {/* ── Theme ─────────────────────────────────────────────────────── */}
        {/* Light / dark — saved on this phone straight away, no Save needed */}
        <Text style={styles.section}>MODE</Text>
        <View style={styles.modeRow} accessibilityRole="radiogroup">
          {[
            { key: "system", label: "System", icon: "phone-portrait-outline" },
            { key: "light",  label: "Light",  icon: "sunny-outline" },
            { key: "dark",   label: "Dark",   icon: "moon-outline" },
          ].map(m => {
            const on = live.appearance === m.key;
            return (
              <TouchableOpacity
                key={m.key}
                style={[styles.modeBtn, on && styles.modeBtnOn]}
                onPress={() => live.setAppearance(m.key)}
                activeOpacity={0.8}
                accessibilityRole="radio"
                accessibilityState={{ selected: on }}
              >
                <Ionicons name={m.icon} size={16} color={on ? COLORS.onPrimary : COLORS.textSecondary} />
                <Text style={[styles.modeText, on && styles.modeTextOn]}>{m.label}</Text>
              </TouchableOpacity>
            );
          })}
        </View>
        <Text style={styles.sectionHint}>
          {live.appearance === "system"
            ? `Follows your phone — ${live.dark ? "dark" : "light"} right now.`
            : "Applies on this phone only."}
        </Text>

        <Text style={styles.section}>COLOUR</Text>

        <TouchableOpacity
          onPress={() => setThemeKey(null)}
          activeOpacity={0.8}
          style={[
            styles.autoRow,
            themeKey === null && { borderColor: preview.primary, backgroundColor: preview.primaryLight },
          ]}
        >
          <Ionicons
            name="sparkles"
            size={20}
            color={themeKey === null ? preview.primary : COLORS.textMuted}
          />
          <View style={{ flex: 1, marginLeft: SPACING.md }}>
            <Text style={styles.rowLabel}>Match my personality</Text>
            <Text style={styles.rowHint}>
              {dominant
                ? `Your quiz says ${dominant} — that's ${THEME_LIST.find((t) => t.key === earnedKey)?.name}.`
                : "Take the quiz and the app picks a colour for you."}
            </Text>
          </View>
          <Ionicons
            name={themeKey === null ? "checkmark-circle" : "ellipse-outline"}
            size={22}
            color={themeKey === null ? preview.primary : COLORS.border}
          />
        </TouchableOpacity>

        <View style={styles.swatchGrid}>
          {THEME_LIST.map((t) => {
            const active = themeKey === t.key;
            return (
              <TouchableOpacity
                key={t.key}
                onPress={() => setThemeKey(t.key)}
                activeOpacity={0.85}
                accessibilityRole="radio"
                accessibilityState={{ selected: active }}
                accessibilityLabel={t.name}
                style={[styles.swatch, active && { borderColor: t.primary, borderWidth: 2 }]}
              >
                <View style={styles.swatchBars}>
                  <View style={[styles.bar, { backgroundColor: t.primary, flex: 2 }]} />
                  <View style={[styles.bar, { backgroundColor: t.accent,  flex: 1 }]} />
                </View>
                <Text style={styles.swatchName} numberOfLines={1}>{t.name}</Text>
                {active && (
                  <View style={[styles.tick, { backgroundColor: t.primary }]}>
                    <Ionicons name="checkmark" size={12} color="#FFFFFF" />
                  </View>
                )}
              </TouchableOpacity>
            );
          })}
        </View>

        {/* ── Profile backdrop ──────────────────────────────────────────── */}
        <Text style={styles.section}>PROFILE BACKDROP</Text>
        <Text style={styles.sectionHint}>
          The banner behind your name. Businesses see this when they open your profile.
        </Text>

        <TouchableOpacity
          onPress={() => setBackdrop(null)}
          activeOpacity={0.8}
          style={[
            styles.noneRow,
            backdrop === null && { borderColor: preview.primary, backgroundColor: preview.primaryLight },
          ]}
        >
          <Text style={styles.rowLabel}>No backdrop</Text>
          <Ionicons
            name={backdrop === null ? "checkmark-circle" : "ellipse-outline"}
            size={22}
            color={backdrop === null ? preview.primary : COLORS.border}
          />
        </TouchableOpacity>

        {BACKDROP_CATEGORIES.map((cat) => (
          <View key={cat}>
            <Text style={styles.catLabel}>{cat}</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              {BACKDROPS.filter((b) => b.category === cat).map((b) => {
                const active = backdrop === b.id;
                return (
                  <TouchableOpacity
                    key={b.id}
                    onPress={() => setBackdrop(b.id)}
                    activeOpacity={0.85}
                    accessibilityLabel={b.name}
                    style={[styles.bdWrap, active && { borderColor: preview.primary, borderWidth: 2 }]}
                  >
                    {/* Rendered through the real backdrop component so what you
                        pick is exactly what the profile will show. */}
                    <JobBackdrop backdropId={b.id} width={128} height={76} style={styles.bd}>
                      <View style={{ flex: 1 }} />
                    </JobBackdrop>
                    <Text style={styles.bdName} numberOfLines={1}>{b.name}</Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>
        ))}
      </ScrollView>

      <View style={styles.footer}>
        <TouchableOpacity
          style={[styles.saveBtn, { backgroundColor: preview.primary }, saving && { opacity: 0.6 }]}
          onPress={save}
          disabled={saving}
          activeOpacity={0.85}
        >
          {saving
            ? <ActivityIndicator color="#FFFFFF" />
            : <Text style={styles.saveTxt}>Save appearance</Text>}
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const makeStyles = (COLORS) => StyleSheet.create({
  safe:   { flex: 1, backgroundColor: COLORS.background },
  header: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    paddingHorizontal: SPACING.md, paddingVertical: SPACING.sm,
  },
  headerTitle: { fontSize: 17, fontWeight: "700", color: COLORS.textPrimary },

  body: { padding: SPACING.lg, paddingBottom: SPACING.xl },

  preview: {
    alignItems: "center", padding: SPACING.lg,
    borderRadius: RADIUS.lg, marginBottom: SPACING.md,
  },
  previewName: { fontSize: 18, fontWeight: "700", marginTop: SPACING.sm },
  previewArch: { fontSize: 13, fontWeight: "600", marginTop: 2 },
  chipRow: { flexDirection: "row", marginTop: SPACING.md },
  chip: {
    paddingHorizontal: SPACING.md, paddingVertical: 7,
    borderRadius: RADIUS.full, marginHorizontal: 4,
  },
  chipTxt: { color: "#FFFFFF", fontSize: 12, fontWeight: "700" },

  modeRow: {
    flexDirection:   "row",
    gap:             6,
    backgroundColor: COLORS.card,
    borderRadius:    RADIUS.full,
    borderWidth:     1,
    borderColor:     COLORS.border,
    padding:         4,
  },
  modeBtn: {
    flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center",
    gap: 6, paddingVertical: 9, borderRadius: RADIUS.full,
  },
  modeBtnOn:  { backgroundColor: COLORS.primary },
  modeText:   { fontSize: 13, fontWeight: "800", color: COLORS.textSecondary },
  modeTextOn: { color: COLORS.onPrimary },
  section: {
    fontSize: 11, letterSpacing: 1.1, fontWeight: "700",
    color: COLORS.textMuted, marginTop: SPACING.lg, marginBottom: SPACING.sm,
  },
  sectionHint: {
    fontSize: 12, color: COLORS.textMuted, marginBottom: SPACING.md, lineHeight: 18,
  },

  autoRow: {
    flexDirection: "row", alignItems: "center",
    padding: SPACING.md, borderRadius: RADIUS.md,
    borderWidth: 1, borderColor: COLORS.border,
    backgroundColor: COLORS.card, marginBottom: SPACING.md,
  },
  rowLabel: { fontSize: 15, fontWeight: "600", color: COLORS.textPrimary },
  rowHint:  { fontSize: 12, color: COLORS.textMuted, marginTop: 2, lineHeight: 17 },

  swatchGrid: { flexDirection: "row", flexWrap: "wrap", marginHorizontal: -4 },
  swatch: {
    width: "31%", margin: "1.16%",
    borderRadius: RADIUS.md, borderWidth: 1, borderColor: COLORS.border,
    backgroundColor: COLORS.card, overflow: "hidden", paddingBottom: 6,
  },
  swatchBars: { flexDirection: "row", height: 44 },
  bar: { height: "100%" },
  swatchName: {
    fontSize: 11, fontWeight: "600", color: COLORS.textSecondary,
    textAlign: "center", marginTop: 5,
  },
  tick: {
    position: "absolute", top: 5, right: 5,
    width: 18, height: 18, borderRadius: 9,
    alignItems: "center", justifyContent: "center",
  },

  noneRow: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    padding: SPACING.md, borderRadius: RADIUS.md,
    borderWidth: 1, borderColor: COLORS.border,
    backgroundColor: COLORS.card, marginBottom: SPACING.md,
  },
  catLabel: {
    fontSize: 12, fontWeight: "700", color: COLORS.textSecondary,
    marginTop: SPACING.md, marginBottom: SPACING.sm,
  },
  bdWrap: {
    marginRight: SPACING.sm, borderRadius: RADIUS.md,
    borderWidth: 1, borderColor: COLORS.border,
    overflow: "hidden", backgroundColor: COLORS.card, paddingBottom: 5,
  },
  bd:     { width: 128, height: 76, minHeight: 76 },
  bdName: {
    fontSize: 11, color: COLORS.textSecondary,
    textAlign: "center", marginTop: 4, width: 128,
  },

  footer: {
    padding: SPACING.lg, paddingTop: SPACING.sm,
    borderTopWidth: 1, borderTopColor: COLORS.border, backgroundColor: COLORS.card,
  },
  saveBtn: { borderRadius: RADIUS.full, paddingVertical: 15, alignItems: "center" },
  saveTxt: { color: "#FFFFFF", fontSize: 16, fontWeight: "700" },
});
