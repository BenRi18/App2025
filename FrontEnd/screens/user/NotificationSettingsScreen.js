// FrontEnd/screens/user/NotificationSettingsScreen.js
//
// Control over the compatibility pings.
//
// The important one is quiet hours. Until now notifyCompatible fired on the
// posting business's clock, so a bar in Lanzarote posting at 18:00 would buzz
// a traveller in Auckland at 05:00. The device reports its own UTC offset here
// and the server suppresses against that, which is what makes the worldwide
// pivot actually liveable.
import React, { useContext, useState, useMemo } from "react";
import {
  View, Text, ScrollView, TouchableOpacity, StyleSheet,
  ActivityIndicator, Alert, Switch, Platform,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { AuthContext } from "../../context/AuthContext";
import { useTheme, useThemedColors } from "../../context/ThemeContext";
import { api } from "../../services/api";
import { describeError } from "../../utils/errors";
import { COLORS, SPACING, RADIUS } from "../../theme";

const THRESHOLDS = [
  { value: 0.65, label: "More jobs",  hint: "Anything that broadly fits" },
  { value: 0.75, label: "Balanced",   hint: "Good matches only" },
  { value: 0.85, label: "Only great", hint: "Strong matches only" },
];

const CAPS = [1, 3, 5, 10];

// Whole hours are enough here, and a 24-item picker beats a time wheel for
// something people set once.
const HOURS = Array.from({ length: 24 }, (_, h) => h);
const fmtHour = (h) => `${String(h).padStart(2, "0")}:00`;

export default function NotificationSettingsScreen({ navigation }) {
  const COLORS = useThemedColors();
  const styles = useMemo(() => makeStyles(COLORS), [COLORS]);
  const { user, setUser } = useContext(AuthContext);
  const theme = useTheme();

  const prefs = user?.notification_prefs ?? {};
  const [enabled,    setEnabled]    = useState(prefs.enabled !== false);
  const [threshold,  setThreshold]  = useState(prefs.threshold  ?? 0.75);
  const [dailyCap,   setDailyCap]   = useState(prefs.daily_cap  ?? 5);
  const [quietStart, setQuietStart] = useState(prefs.quiet_start ?? 22);
  const [quietEnd,   setQuietEnd]   = useState(prefs.quiet_end   ?? 8);
  const [editing,    setEditing]    = useState(null);   // 'start' | 'end' | null
  const [saving,     setSaving]     = useState(false);

  // Minutes AHEAD of UTC, which is the opposite sign to getTimezoneOffset().
  // Sent on every save so the server follows the user as they travel.
  const tzOffset = -new Date().getTimezoneOffset();
  const tzLabel  = `UTC${tzOffset >= 0 ? "+" : "-"}${String(Math.floor(Math.abs(tzOffset) / 60)).padStart(2, "0")}:${String(Math.abs(tzOffset) % 60).padStart(2, "0")}`;

  const save = async () => {
    setSaving(true);
    try {
      const res = await api.put("/auth/me", {
        notification_prefs: {
          enabled,
          threshold,
          daily_cap:   dailyCap,
          quiet_start: quietStart,
          quiet_end:   quietEnd,
          tz_offset:   tzOffset,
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

  const quietOff = quietStart === quietEnd;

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
        <Text style={styles.headerTitle}>Notifications</Text>
        <View style={{ width: 26 }} />
      </View>

      <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
        <View style={styles.switchRow}>
          <View style={{ flex: 1, paddingRight: SPACING.md }}>
            <Text style={styles.rowLabel}>Job match alerts</Text>
            <Text style={styles.rowHint}>
              A ping when a business posts something that fits you.
            </Text>
          </View>
          <Switch
            value={enabled}
            onValueChange={setEnabled}
            trackColor={{ true: theme.primary, false: COLORS.border }}
          />
        </View>

        {enabled && (
          <>
            {/* ── Threshold ──────────────────────────────────────────────── */}
            <Text style={styles.section}>HOW PICKY</Text>
            {THRESHOLDS.map((t) => {
              const active = Math.abs(threshold - t.value) < 0.001;
              return (
                <TouchableOpacity
                  key={t.value}
                  onPress={() => setThreshold(t.value)}
                  activeOpacity={0.8}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: active }}
                  style={[
                    styles.optionRow,
                    active && { borderColor: theme.primary, backgroundColor: theme.primaryLight },
                  ]}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={styles.rowLabel}>{t.label}</Text>
                    <Text style={styles.rowHint}>{t.hint}</Text>
                  </View>
                  <Ionicons
                    name={active ? "checkmark-circle" : "ellipse-outline"}
                    size={22}
                    color={active ? theme.primary : COLORS.border}
                  />
                </TouchableOpacity>
              );
            })}

            {/* ── Daily cap ──────────────────────────────────────────────── */}
            <Text style={styles.section}>AT MOST PER DAY</Text>
            <View style={styles.capRow}>
              {CAPS.map((c) => {
                const active = dailyCap === c;
                return (
                  <TouchableOpacity
                    key={c}
                    onPress={() => setDailyCap(c)}
                    activeOpacity={0.8}
                    style={[
                      styles.cap,
                      active && { backgroundColor: theme.primary, borderColor: theme.primary },
                    ]}
                  >
                    <Text style={[styles.capTxt, active && { color: "#FFFFFF" }]}>{c}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* ── Quiet hours ────────────────────────────────────────────── */}
            <Text style={styles.section}>QUIET HOURS</Text>
            <View style={styles.quietCard}>
              <View style={styles.quietRow}>
                <TouchableOpacity
                  style={styles.quietBtn}
                  onPress={() => setEditing(editing === "start" ? null : "start")}
                  activeOpacity={0.8}
                >
                  <Text style={styles.quietLabel}>From</Text>
                  <Text style={[styles.quietValue, { color: theme.primary }]}>
                    {fmtHour(quietStart)}
                  </Text>
                </TouchableOpacity>
                <Ionicons name="arrow-forward" size={18} color={COLORS.textMuted} />
                <TouchableOpacity
                  style={styles.quietBtn}
                  onPress={() => setEditing(editing === "end" ? null : "end")}
                  activeOpacity={0.8}
                >
                  <Text style={styles.quietLabel}>Until</Text>
                  <Text style={[styles.quietValue, { color: theme.primary }]}>
                    {fmtHour(quietEnd)}
                  </Text>
                </TouchableOpacity>
              </View>

              {editing && (
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  style={styles.hourStrip}
                  contentContainerStyle={{ paddingVertical: SPACING.sm }}
                >
                  {HOURS.map((h) => {
                    const current = editing === "start" ? quietStart : quietEnd;
                    const active  = current === h;
                    return (
                      <TouchableOpacity
                        key={h}
                        onPress={() => {
                          editing === "start" ? setQuietStart(h) : setQuietEnd(h);
                          setEditing(null);
                        }}
                        style={[
                          styles.hour,
                          active && { backgroundColor: theme.primary, borderColor: theme.primary },
                        ]}
                      >
                        <Text style={[styles.hourTxt, active && { color: "#FFFFFF" }]}>
                          {fmtHour(h)}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>
              )}

              <Text style={styles.tz}>
                {quietOff
                  ? "Quiet hours are off — set two different times to switch them on."
                  : `No alerts between ${fmtHour(quietStart)} and ${fmtHour(quietEnd)}, your local time.`}
                {"\n"}Your device reports {tzLabel}. This follows you when you travel.
              </Text>
            </View>
          </>
        )}

        {Platform.OS === "ios" && (
          <Text style={styles.note}>
            If you turned notifications off for JobSwipe in iOS Settings, these
            won't come through until you turn them back on there.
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
            : <Text style={styles.saveTxt}>Save</Text>}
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

  section: {
    fontSize: 11, letterSpacing: 1.1, fontWeight: "700",
    color: COLORS.textMuted, marginTop: SPACING.lg, marginBottom: SPACING.sm,
  },

  switchRow: {
    flexDirection: "row", alignItems: "center",
    padding: SPACING.md, borderRadius: RADIUS.md,
    borderWidth: 1, borderColor: COLORS.border, backgroundColor: COLORS.card,
  },
  optionRow: {
    flexDirection: "row", alignItems: "center",
    padding: SPACING.md, borderRadius: RADIUS.md,
    borderWidth: 1, borderColor: COLORS.border,
    backgroundColor: COLORS.card, marginBottom: SPACING.sm,
  },
  rowLabel: { fontSize: 15, fontWeight: "600", color: COLORS.textPrimary },
  rowHint:  { fontSize: 12, color: COLORS.textMuted, marginTop: 2, lineHeight: 17 },

  capRow: { flexDirection: "row" },
  cap: {
    flex: 1, marginRight: SPACING.sm, paddingVertical: 13,
    borderRadius: RADIUS.sm, borderWidth: 1, borderColor: COLORS.border,
    backgroundColor: COLORS.card, alignItems: "center",
  },
  capTxt: { fontSize: 15, fontWeight: "700", color: COLORS.textSecondary },

  quietCard: {
    padding: SPACING.md, borderRadius: RADIUS.md,
    borderWidth: 1, borderColor: COLORS.border, backgroundColor: COLORS.card,
  },
  quietRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  quietBtn: { flex: 1, alignItems: "center", paddingVertical: SPACING.sm },
  quietLabel: { fontSize: 12, color: COLORS.textMuted, marginBottom: 2 },
  quietValue: { fontSize: 22, fontWeight: "700" },

  hourStrip: { marginTop: SPACING.sm, borderTopWidth: 1, borderTopColor: COLORS.border },
  hour: {
    paddingHorizontal: SPACING.md, paddingVertical: 9, marginRight: SPACING.sm,
    borderRadius: RADIUS.full, borderWidth: 1, borderColor: COLORS.border,
  },
  hourTxt: { fontSize: 13, fontWeight: "600", color: COLORS.textSecondary },

  tz: { fontSize: 12, color: COLORS.textMuted, marginTop: SPACING.md, lineHeight: 18 },
  note: {
    fontSize: 12, color: COLORS.textMuted, marginTop: SPACING.lg, lineHeight: 18,
  },

  footer: {
    padding: SPACING.lg, paddingTop: SPACING.sm,
    borderTopWidth: 1, borderTopColor: COLORS.border, backgroundColor: COLORS.card,
  },
  saveBtn: { borderRadius: RADIUS.full, paddingVertical: 15, alignItems: "center" },
  saveTxt: { color: "#FFFFFF", fontSize: 16, fontWeight: "700" },
});
