// FrontEnd/screens/user/AvailabilityScreen.js
//
// Which days and which parts of the day the person can actually work.
//
// This is the thing people filter on first in hospitality, and until now the
// app never asked. `shift_pattern` here is scored in BackEnd/utils/fitSignals.js
// against the same shape on each listing.
//
// Not to be confused with the older `availability` field, which is how soon
// they can start — that still lives on the Edit profile screen.
import React, { useContext, useState, useCallback, useMemo } from "react";
import {
  View, Text, ScrollView, TouchableOpacity, StyleSheet,
  ActivityIndicator, Alert, Switch,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { AuthContext } from "../../context/AuthContext";
import { useTheme, useThemedColors } from "../../context/ThemeContext";
import { api } from "../../services/api";
import { describeError } from "../../utils/errors";
import { COLORS, SPACING, RADIUS } from "../../theme";

const DAYS = [
  { key: "mon", label: "Mon" }, { key: "tue", label: "Tue" }, { key: "wed", label: "Wed" },
  { key: "thu", label: "Thu" }, { key: "fri", label: "Fri" }, { key: "sat", label: "Sat" },
  { key: "sun", label: "Sun" },
];

const TIMES = [
  { key: "morning",   label: "Morning",   hint: "Before noon",  icon: "sunny-outline" },
  { key: "afternoon", label: "Afternoon", hint: "Noon to 6pm",  icon: "partly-sunny-outline" },
  { key: "evening",   label: "Evening",   hint: "6pm to 11pm",  icon: "moon-outline" },
  { key: "night",     label: "Night",     hint: "Late shifts",  icon: "cloudy-night-outline" },
];

const PRESETS = [
  { label: "Every day",  days: DAYS.map((d) => d.key) },
  { label: "Weekdays",   days: ["mon", "tue", "wed", "thu", "fri"] },
  { label: "Weekends",   days: ["sat", "sun"] },
];

export default function AvailabilityScreen({ navigation }) {
  const COLORS = useThemedColors();
  const styles = useMemo(() => makeStyles(COLORS), [COLORS]);
  const { user, setUser } = useContext(AuthContext);
  const theme = useTheme();

  const existing = user?.shift_pattern ?? {};
  const [days,     setDays]     = useState(existing.days  ?? []);
  const [times,    setTimes]    = useState(existing.times ?? []);
  const [seasonal, setSeasonal] = useState(existing.seasonal !== false);
  const [saving,   setSaving]   = useState(false);

  const toggle = useCallback((list, setList, key) => {
    setList(list.includes(key) ? list.filter((k) => k !== key) : [...list, key]);
  }, []);

  const applyPreset = (preset) => {
    // Tapping an active preset clears it, so the row works as a toggle.
    const same = preset.days.length === days.length && preset.days.every((d) => days.includes(d));
    setDays(same ? [] : preset.days);
  };

  const save = async () => {
    setSaving(true);
    try {
      const res = await api.put("/auth/me", {
        shift_pattern: {
          days,
          times,
          seasonal,
          // start_date stays untouched here; it belongs with "how soon can you
          // start", not with "which shifts".
        },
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

  const nothingPicked = days.length === 0 && times.length === 0;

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
        <Text style={styles.headerTitle}>Availability</Text>
        <View style={{ width: 26 }} />
      </View>

      <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
        <Text style={styles.lead}>
          Tell us when you can work and we'll push those shifts to the top of your deck.
          Leave it blank and you'll keep seeing everything.
        </Text>

        {/* ── Days ─────────────────────────────────────────────────────────── */}
        <Text style={styles.section}>WHICH DAYS</Text>
        <View style={styles.presetRow}>
          {PRESETS.map((p) => {
            const active = p.days.length === days.length && p.days.every((d) => days.includes(d));
            return (
              <TouchableOpacity
                key={p.label}
                onPress={() => applyPreset(p)}
                activeOpacity={0.8}
                style={[
                  styles.preset,
                  active && { backgroundColor: theme.primary, borderColor: theme.primary },
                ]}
              >
                <Text style={[styles.presetTxt, active && { color: "#FFFFFF" }]}>{p.label}</Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <View style={styles.dayRow}>
          {DAYS.map((d) => {
            const active = days.includes(d.key);
            return (
              <TouchableOpacity
                key={d.key}
                onPress={() => toggle(days, setDays, d.key)}
                activeOpacity={0.8}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: active }}
                style={[
                  styles.day,
                  active && { backgroundColor: theme.primary, borderColor: theme.primary },
                ]}
              >
                <Text style={[styles.dayTxt, active && { color: "#FFFFFF" }]}>{d.label}</Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* ── Times ────────────────────────────────────────────────────────── */}
        <Text style={styles.section}>WHICH SHIFTS</Text>
        {TIMES.map((t) => {
          const active = times.includes(t.key);
          return (
            <TouchableOpacity
              key={t.key}
              onPress={() => toggle(times, setTimes, t.key)}
              activeOpacity={0.8}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: active }}
              style={[
                styles.timeRow,
                active && { borderColor: theme.primary, backgroundColor: theme.primaryLight },
              ]}
            >
              <Ionicons
                name={t.icon}
                size={22}
                color={active ? theme.primary : COLORS.textMuted}
              />
              <View style={{ flex: 1, marginLeft: SPACING.md }}>
                <Text style={styles.timeLabel}>{t.label}</Text>
                <Text style={styles.timeHint}>{t.hint}</Text>
              </View>
              <Ionicons
                name={active ? "checkmark-circle" : "ellipse-outline"}
                size={22}
                color={active ? theme.primary : COLORS.border}
              />
            </TouchableOpacity>
          );
        })}

        {/* ── Seasonal ─────────────────────────────────────────────────────── */}
        <Text style={styles.section}>SEASONAL WORK</Text>
        <View style={styles.switchRow}>
          <View style={{ flex: 1, paddingRight: SPACING.md }}>
            <Text style={styles.timeLabel}>Open to season contracts</Text>
            <Text style={styles.timeHint}>
              Turn this off if you're only looking for year-round work.
            </Text>
          </View>
          <Switch
            value={seasonal}
            onValueChange={setSeasonal}
            trackColor={{ true: theme.primary, false: COLORS.border }}
          />
        </View>

        {nothingPicked && (
          <Text style={styles.note}>
            Nothing selected yet — your deck won't be filtered by availability.
          </Text>
        )}
      </ScrollView>

      <View style={styles.footer}>
        <TouchableOpacity
          style={[styles.saveBtn, { backgroundColor: theme.primary }, saving && { opacity: 0.6 }]}
          onPress={save}
          disabled={saving}
          activeOpacity={0.85}
        >
          {saving
            ? <ActivityIndicator color="#FFFFFF" />
            : <Text style={styles.saveTxt}>Save availability</Text>}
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
  lead: { fontSize: 14, lineHeight: 21, color: COLORS.textSecondary, marginBottom: SPACING.lg },

  section: {
    fontSize: 11, letterSpacing: 1.1, fontWeight: "700",
    color: COLORS.textMuted, marginTop: SPACING.lg, marginBottom: SPACING.sm,
  },

  presetRow: { flexDirection: "row", marginBottom: SPACING.md },
  preset: {
    paddingHorizontal: SPACING.md, paddingVertical: 7,
    borderRadius: RADIUS.full, borderWidth: 1, borderColor: COLORS.border,
    marginRight: SPACING.sm, backgroundColor: COLORS.card,
  },
  presetTxt: { fontSize: 13, fontWeight: "600", color: COLORS.textSecondary },

  dayRow: { flexDirection: "row", justifyContent: "space-between" },
  day: {
    flex: 1, marginHorizontal: 2, paddingVertical: 12,
    borderRadius: RADIUS.sm, borderWidth: 1, borderColor: COLORS.border,
    backgroundColor: COLORS.card, alignItems: "center",
  },
  dayTxt: { fontSize: 12, fontWeight: "700", color: COLORS.textSecondary },

  timeRow: {
    flexDirection: "row", alignItems: "center",
    padding: SPACING.md, borderRadius: RADIUS.md,
    borderWidth: 1, borderColor: COLORS.border,
    backgroundColor: COLORS.card, marginBottom: SPACING.sm,
  },
  timeLabel: { fontSize: 15, fontWeight: "600", color: COLORS.textPrimary },
  timeHint:  { fontSize: 12, color: COLORS.textMuted, marginTop: 2 },

  switchRow: {
    flexDirection: "row", alignItems: "center",
    padding: SPACING.md, borderRadius: RADIUS.md,
    borderWidth: 1, borderColor: COLORS.border, backgroundColor: COLORS.card,
  },

  note: {
    fontSize: 13, color: COLORS.textMuted, marginTop: SPACING.lg,
    fontStyle: "italic", lineHeight: 19,
  },

  footer: {
    padding: SPACING.lg, paddingTop: SPACING.sm,
    borderTopWidth: 1, borderTopColor: COLORS.border, backgroundColor: COLORS.card,
  },
  saveBtn: { borderRadius: RADIUS.full, paddingVertical: 15, alignItems: "center" },
  saveTxt: { color: "#FFFFFF", fontSize: 16, fontWeight: "700" },
});
