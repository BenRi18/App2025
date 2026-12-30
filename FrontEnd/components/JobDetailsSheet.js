// FrontEnd/components/JobDetailsSheet.js
//
// Tap a card in the deck → this slides up with everything the card had to
// cut: the full description, the shifts the role needs, languages, start
// date and the business's own words. Skip / Save / Apply at the bottom act on
// the same card, so a user can decide without closing it first.
//
// Built on Modal + Animated + PanResponder — no bottom-sheet library, so no
// native dependency to keep in step with React Native upgrades. Drag the
// handle down (or tap outside) to close.
import React, { useEffect, useRef, useState } from "react";
import {
  Modal, View, Text, StyleSheet, TouchableOpacity, ScrollView,
  Animated, PanResponder, Dimensions, Easing, TouchableWithoutFeedback,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import JobBackdrop from "./JobBackdrop";
import { getBackdrop, suggestBackdrop } from "../constants/backdrops";
import { useThemedColors } from "../context/ThemeContext";
import { SPACING, RADIUS, TYPE } from "../theme";

const DAYS  = [["mon", "M"], ["tue", "T"], ["wed", "W"], ["thu", "T"], ["fri", "F"], ["sat", "S"], ["sun", "S"]];
const TIMES = { morning: "Mornings", afternoon: "Afternoons", evening: "Evenings", night: "Nights" };

function formatStart(d) {
  if (!d) return null;
  const date = new Date(d);
  if (Number.isNaN(date.getTime())) return null;
  if (date <= new Date()) return "Starts as soon as possible";
  return `Starts ${date.toLocaleDateString(undefined, { day: "numeric", month: "long" })}`;
}

/**
 * @param item     a feed item { job, business, match_score, distance_km, match_reasons }, or null
 * @param saved    whether this job is already on the shortlist
 * @param onClose  () => void
 * @param onSkip / onSave / onApply  () => void — the sheet closes itself first
 */
export default function JobDetailsSheet({ item, saved, onClose, onSkip, onSave, onApply }) {
  const C = useThemedColors();
  const insets = useSafeAreaInsets();
  const H = Dimensions.get("window").height;

  // Keep the last item while the close animation runs
  const [shown, setShown] = useState(item);
  const y    = useRef(new Animated.Value(H)).current;
  const fade = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (item) {
      setShown(item);
      y.setValue(H);
      Animated.parallel([
        Animated.spring(y, { toValue: 0, friction: 9, tension: 70, useNativeDriver: true }),
        Animated.timing(fade, { toValue: 1, duration: 220, useNativeDriver: true }),
      ]).start();
    }
  }, [item]); // eslint-disable-line react-hooks/exhaustive-deps

  const close = (after) => {
    Animated.parallel([
      Animated.timing(y, { toValue: H, duration: 220, easing: Easing.in(Easing.quad), useNativeDriver: true }),
      Animated.timing(fade, { toValue: 0, duration: 220, useNativeDriver: true }),
    ]).start(() => {
      setShown(null);
      onClose?.();
      after?.();
    });
  };

  // Drag-to-dismiss on the handle and header
  const pan = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_e, g) => g.dy > 6 && Math.abs(g.dy) > Math.abs(g.dx),
      onPanResponderMove: (_e, g) => { if (g.dy > 0) y.setValue(g.dy); },
      onPanResponderRelease: (_e, g) => {
        if (g.dy > 120 || g.vy > 1.1) close();
        else Animated.spring(y, { toValue: 0, friction: 8, useNativeDriver: true }).start();
      },
    })
  ).current;

  if (!shown) return null;

  const { job = {}, business = {}, match_score, distance_km, match_reasons } = shown;
  const bd = getBackdrop(job.backdrop ?? suggestBackdrop(job.archetype));
  const sp = job.shift_pattern ?? {};
  const days  = new Set(sp.days ?? []);
  const times = (sp.times ?? []).map(t => TIMES[t]).filter(Boolean);
  const start = formatStart(sp.start_date);
  const langs = job.languages_required ?? [];
  const description = job.description ?? job.job_description;
  const hasShifts = days.size > 0 || times.length > 0 || sp.seasonal != null || start;

  const Section = ({ icon, title, children }) => (
    <View style={styles.section}>
      <View style={styles.sectionHead}>
        <Ionicons name={icon} size={14} color={C.primary} />
        <Text style={[styles.sectionTitle, { color: C.primary }]}>{title}</Text>
      </View>
      {children}
    </View>
  );

  return (
    <Modal visible transparent animationType="none" statusBarTranslucent onRequestClose={() => close()}>
      <TouchableWithoutFeedback onPress={() => close()} accessibilityLabel="Close details">
        <Animated.View style={[styles.scrim, { opacity: fade }]} />
      </TouchableWithoutFeedback>

      <Animated.View
        style={[
          styles.sheet,
          { backgroundColor: C.card, maxHeight: H * 0.9, paddingBottom: insets.bottom + SPACING.sm },
          { transform: [{ translateY: y }] },
        ]}
      >
        {/* Handle + header: the draggable part */}
        <View {...pan.panHandlers}>
          <JobBackdrop backdropId={bd.id} width={400} height={140} style={styles.header}>
            <View style={styles.handleWrap}>
              <View style={[styles.handle, { backgroundColor: bd.ink, opacity: 0.35 }]} />
            </View>
            <View style={styles.headerInner}>
              <View style={styles.headerTop}>
                <Text style={[styles.eyebrow, { color: bd.muted }]} numberOfLines={1}>
                  {business.business_name}{business.city ? ` · ${business.city}` : ""}
                </Text>
                {typeof match_score === "number" ? (
                  <View style={[styles.score, { backgroundColor: bd.accent }]}>
                    <Ionicons name="flash" size={11} color={bd.ink} />
                    <Text style={[styles.scoreText, { color: bd.ink }]}>{Math.round(match_score)}%</Text>
                  </View>
                ) : null}
              </View>
              <Text style={[styles.title, { color: bd.ink }]} numberOfLines={2}>{job.job_title}</Text>
            </View>
          </JobBackdrop>
        </View>

        <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
          {/* Terms */}
          <View style={styles.chips}>
            {job.job_type ? (
              <View style={[styles.chip, { backgroundColor: C.primaryLight }]}>
                <Ionicons name="time-outline" size={12} color={C.primary} />
                <Text style={[styles.chipText, { color: C.primary }]}>{job.job_type}</Text>
              </View>
            ) : null}
            {typeof distance_km === "number" ? (
              <View style={[styles.chip, { backgroundColor: C.primaryLight }]}>
                <Ionicons name="location-outline" size={12} color={C.primary} />
                <Text style={[styles.chipText, { color: C.primary }]}>
                  {distance_km < 1 ? "Nearby" : `${distance_km} km away`}
                </Text>
              </View>
            ) : null}
            {job.salary_range ? (
              <View style={[styles.chip, { backgroundColor: C.accentLight }]}>
                <Ionicons name="cash-outline" size={12} color={C.accentText} />
                <Text style={[styles.chipText, { color: C.accentText }]}>{job.salary_range}</Text>
              </View>
            ) : null}
          </View>

          {match_reasons?.length ? (
            <Section icon="sparkles-outline" title="Why it fits you">
              {match_reasons.map(r => (
                <View key={r.text} style={styles.reasonRow}>
                  <Ionicons name={`${r.icon}-outline`} size={14} color={C.accentText} />
                  <Text style={[styles.reasonText, { color: C.textSecondary }]}>{r.text}</Text>
                </View>
              ))}
            </Section>
          ) : null}

          {description ? (
            <Section icon="reader-outline" title="The role">
              <Text style={[styles.para, { color: C.textSecondary }]}>{description}</Text>
            </Section>
          ) : null}

          {hasShifts ? (
            <Section icon="calendar-outline" title="When you'd work">
              {days.size > 0 ? (
                <View style={styles.days}>
                  {DAYS.map(([k, l]) => {
                    const on = days.has(k);
                    return (
                      <View
                        key={k}
                        style={[styles.day, { backgroundColor: on ? C.primary : C.background, borderColor: on ? C.primary : C.border }]}
                        accessibilityLabel={`${k} ${on ? "yes" : "no"}`}
                      >
                        <Text style={[styles.dayText, { color: on ? C.onPrimary : C.textMuted }]}>{l}</Text>
                      </View>
                    );
                  })}
                </View>
              ) : null}
              {times.length ? (
                <Text style={[styles.meta, { color: C.textSecondary }]}>{times.join(" · ")}</Text>
              ) : null}
              {sp.seasonal != null ? (
                <Text style={[styles.meta, { color: C.textSecondary }]}>
                  {sp.seasonal ? "Seasonal contract" : "Year-round"}
                </Text>
              ) : null}
              {start ? <Text style={[styles.meta, { color: C.textSecondary }]}>{start}</Text> : null}
            </Section>
          ) : null}

          {langs.length ? (
            <Section icon="language-outline" title="Languages needed">
              <View style={styles.chips}>
                {langs.map(l => (
                  <View key={l} style={[styles.chip, { backgroundColor: C.background, borderColor: C.border, borderWidth: 1 }]}>
                    <Text style={[styles.chipText, { color: C.textPrimary }]}>{l}</Text>
                  </View>
                ))}
              </View>
            </Section>
          ) : null}

          {business.description || business.industry ? (
            <Section icon="storefront-outline" title={`About ${business.business_name ?? "the business"}`}>
              {business.industry ? (
                <Text style={[styles.meta, { color: C.textMuted }]}>{business.industry}</Text>
              ) : null}
              {business.description ? (
                <Text style={[styles.para, { color: C.textSecondary }]}>{business.description}</Text>
              ) : null}
              {business.street ? (
                <Text style={[styles.meta, { color: C.textMuted }]}>
                  {business.street}{business.city ? `, ${business.city}` : ""}
                </Text>
              ) : null}
            </Section>
          ) : null}
        </ScrollView>

        {/* Decide without closing first */}
        <View style={[styles.actions, { borderTopColor: C.border }]}>
          <TouchableOpacity
            style={[styles.round, { borderColor: C.border }]}
            onPress={() => close(onSkip)}
            accessibilityLabel="Skip this job"
          >
            <Ionicons name="close" size={24} color={C.textMuted} />
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.round, { borderColor: C.border }]}
            onPress={onSave}
            accessibilityLabel={saved ? "Saved" : "Save for later"}
          >
            <Ionicons name={saved ? "bookmark" : "bookmark-outline"} size={20} color={saved ? C.primary : C.textMuted} />
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.apply, { backgroundColor: C.accent }]}
            onPress={() => close(onApply)}
            activeOpacity={0.85}
            accessibilityLabel="Apply to this job"
          >
            <Text style={[styles.applyText, { color: C.onAccent }]}>Apply</Text>
            <Ionicons name="arrow-forward" size={17} color={C.onAccent} />
          </TouchableOpacity>
        </View>
      </Animated.View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  scrim: { ...StyleSheet.absoluteFillObject, backgroundColor: "rgba(15,30,32,0.45)" },
  sheet: {
    position:             "absolute",
    left:                 0,
    right:                0,
    bottom:               0,
    borderTopLeftRadius:  RADIUS.xl,
    borderTopRightRadius: RADIUS.xl,
    overflow:             "hidden",
  },
  header:      { width: "100%", minHeight: 140 },
  handleWrap:  { alignItems: "center", paddingTop: 8 },
  handle:      { width: 40, height: 5, borderRadius: 3 },
  headerInner: { padding: SPACING.lg, paddingTop: SPACING.sm },
  headerTop:   { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  eyebrow:     { ...TYPE.eyebrow, flexShrink: 1 },
  score: {
    flexDirection: "row", alignItems: "center", gap: 4,
    borderRadius: RADIUS.full, paddingHorizontal: 9, paddingVertical: 4,
  },
  scoreText: { fontSize: 12, fontWeight: "800" },
  title:     { fontSize: 26, fontWeight: "900", letterSpacing: -0.5, lineHeight: 31, marginTop: SPACING.sm },

  body:  { padding: SPACING.lg, gap: SPACING.lg },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: SPACING.sm },
  chip: {
    flexDirection: "row", alignItems: "center", gap: 5,
    borderRadius: RADIUS.full, paddingHorizontal: 11, paddingVertical: 6,
  },
  chipText: { fontSize: 12.5, fontWeight: "700" },

  section:      { gap: SPACING.sm },
  sectionHead:  { flexDirection: "row", alignItems: "center", gap: 6 },
  sectionTitle: { fontSize: 11, fontWeight: "900", letterSpacing: 1.2, textTransform: "uppercase" },
  para:         { fontSize: 14.5, lineHeight: 22 },
  meta:         { fontSize: 13, fontWeight: "600" },
  reasonRow:    { flexDirection: "row", alignItems: "center", gap: 8 },
  reasonText:   { fontSize: 14, fontWeight: "600", flexShrink: 1 },

  days:    { flexDirection: "row", gap: 6 },
  day: {
    width: 34, height: 34, borderRadius: 17, borderWidth: 1,
    alignItems: "center", justifyContent: "center",
  },
  dayText: { fontSize: 13, fontWeight: "800" },

  actions: {
    flexDirection:  "row",
    alignItems:     "center",
    gap:            SPACING.sm,
    paddingHorizontal: SPACING.lg,
    paddingTop:     SPACING.md,
    borderTopWidth: 1,
  },
  round: {
    width: 50, height: 50, borderRadius: 25, borderWidth: 1.5,
    alignItems: "center", justifyContent: "center",
  },
  apply: {
    flex: 1, height: 50, borderRadius: 25,
    flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8,
  },
  applyText: { color: "#FFF", fontSize: 16, fontWeight: "900" },
});
