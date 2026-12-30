// FrontEnd/components/WhyModal.js
//
// "Why am I seeing this?" — the long form behind the match chips.
//
// It shows every weighted signal, including the ones that scored badly. A
// panel that only lists what went well isn't an explanation, it's marketing;
// and in hiring, being able to see what counted against you is the difference
// between a ranking people trust and one they assume is rigged.
//
// Reads `match_explain`, which the backend ranker builds in utils/matchScore.js.
import React, { useMemo } from "react";
import { Modal, View, Text, ScrollView, TouchableOpacity, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { COLORS, SPACING, RADIUS, SHADOWS } from "../theme";
import { useTheme, useThemedColors } from "../context/ThemeContext";

/** Strength bands — a bar alone doesn't say whether 0.6 is good. */
function band(strength) {
  if (strength >= 0.8)  return { label: "Strong",  color: COLORS.success };
  if (strength >= 0.55) return { label: "Good",    color: COLORS.info };
  if (strength >= 0.35) return { label: "Neutral", color: COLORS.textMuted };
  return                       { label: "Weak",    color: COLORS.warning };
}

export default function WhyModal({ visible, onClose, item }) {
  const COLORS = useThemedColors();
  const styles = useMemo(() => makeStyles(COLORS), [COLORS]);
  const theme   = useTheme();
  const rows    = item?.match_explain ?? [];
  const score   = item?.match_score;
  const km      = item?.match_breakdown?.distance_km;
  const title   = item?.job_listing?.job_title ?? item?.business_name ?? "this job";

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          {/* Header */}
          <View style={styles.header}>
            <View style={{ flex: 1 }}>
              <Text style={styles.eyebrow}>WHY YOU'RE SEEING THIS</Text>
              <Text style={styles.title} numberOfLines={2}>{title}</Text>
            </View>
            <TouchableOpacity
              onPress={onClose}
              hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
              accessibilityLabel="Close"
            >
              <Ionicons name="close" size={24} color={COLORS.textSecondary} />
            </TouchableOpacity>
          </View>

          {typeof score === "number" && (
            <View style={[styles.scoreRow, { backgroundColor: theme.primaryLight }]}>
              <Text style={[styles.scoreNum, { color: theme.primary }]}>{score}</Text>
              <Text style={styles.scoreLabel}>
                out of 100{km != null ? ` · ${km} km away` : ""}
              </Text>
            </View>
          )}

          {rows.length === 0 ? (
            <Text style={styles.empty}>
              No breakdown available for this card yet. Pull down on the deck to refresh.
            </Text>
          ) : (
            <ScrollView style={{ maxHeight: 360 }} showsVerticalScrollIndicator={false}>
              {rows.map((r) => {
                const b = band(r.strength);
                return (
                  <View key={r.key} style={styles.row}>
                    <Ionicons
                      name={r.icon}
                      size={18}
                      color={COLORS.textSecondary}
                      style={{ width: 26 }}
                    />
                    <View style={{ flex: 1 }}>
                      <View style={styles.rowTop}>
                        <Text style={styles.rowLabel}>{r.label}</Text>
                        <Text style={[styles.rowBand, { color: b.color }]}>{b.label}</Text>
                      </View>
                      <View style={styles.track}>
                        <View
                          style={[
                            styles.fill,
                            {
                              width: `${Math.round(r.strength * 100)}%`,
                              backgroundColor: b.color,
                            },
                          ]}
                        />
                      </View>
                      <Text style={styles.rowMeta}>
                        {r.points} of {r.max} points
                      </Text>
                    </View>
                  </View>
                );
              })}
            </ScrollView>
          )}

          <Text style={styles.footnote}>
            Scores come from your profile, your quiz answers and what you swipe on.
            Change any of them in your profile and the ranking changes with it.
          </Text>

          <TouchableOpacity
            style={[styles.doneBtn, { backgroundColor: theme.primary }]}
            onPress={onClose}
            activeOpacity={0.85}
          >
            <Text style={styles.doneTxt}>Got it</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const makeStyles = (COLORS) => StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(12,20,22,0.45)",
    justifyContent: "flex-end",
  },
  sheet: {
    backgroundColor: COLORS.card,
    borderTopLeftRadius:  RADIUS.xl,
    borderTopRightRadius: RADIUS.xl,
    padding: SPACING.lg,
    paddingBottom: SPACING.xl,
    ...(SHADOWS?.lg ?? {}),
  },
  header:  { flexDirection: "row", alignItems: "flex-start", marginBottom: SPACING.md },
  eyebrow: {
    fontSize: 11, letterSpacing: 1.1, fontWeight: "700",
    color: COLORS.textMuted, marginBottom: 4,
  },
  title:   { fontSize: 20, fontWeight: "700", color: COLORS.textPrimary },

  scoreRow: {
    flexDirection: "row", alignItems: "baseline",
    paddingVertical: SPACING.sm, paddingHorizontal: SPACING.md,
    borderRadius: RADIUS.md, marginBottom: SPACING.md,
  },
  scoreNum:   { fontSize: 28, fontWeight: "800", marginRight: SPACING.sm },
  scoreLabel: { fontSize: 13, color: COLORS.textSecondary },

  row:     { flexDirection: "row", alignItems: "flex-start", marginBottom: SPACING.md },
  rowTop:  { flexDirection: "row", justifyContent: "space-between", alignItems: "baseline" },
  rowLabel:{ fontSize: 14, fontWeight: "600", color: COLORS.textPrimary },
  rowBand: { fontSize: 12, fontWeight: "700" },
  track: {
    height: 6, borderRadius: 3,
    backgroundColor: COLORS.border,
    marginTop: 6, overflow: "hidden",
  },
  fill:    { height: 6, borderRadius: 3 },
  rowMeta: { fontSize: 11, color: COLORS.textMuted, marginTop: 4 },

  empty:   { fontSize: 14, color: COLORS.textSecondary, paddingVertical: SPACING.lg },
  footnote:{
    fontSize: 12, color: COLORS.textMuted, lineHeight: 17,
    marginTop: SPACING.sm, marginBottom: SPACING.md,
  },
  doneBtn: {
    borderRadius: RADIUS.full, paddingVertical: 14, alignItems: "center",
  },
  doneTxt: { color: "#FFFFFF", fontSize: 16, fontWeight: "700" },
});
