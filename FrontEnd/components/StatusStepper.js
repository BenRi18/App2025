// FrontEnd/components/StatusStepper.js
//
// Where an application stands, as a row of connected steps. Only stages the
// system can actually know are shown — sent, under review, the business's
// decision, then the chat — so it never claims "viewed" when nothing tracks it.
import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useThemedColors } from "../context/ThemeContext";

/**
 * The steps for an application from GET /swipes/applications.
 * @param status  accepted | rejected | in_review — the outcome
 * @param stage   applied | viewed | shortlisted | rejected | hired — how far the
 *                business has got (set when they open the CV or change status)
 */
export function stepsForStatus(status, stage = "applied") {
  if (status === "accepted") {
    return [
      { label: "Sent",    state: "done" },
      { label: "Seen",    state: "done" },
      { label: "Matched", state: "done" },
      { label: "Chat",    state: "current" },
    ];
  }
  if (status === "rejected") {
    return [
      { label: "Sent",          state: "done" },
      { label: "Seen",          state: "done" },
      { label: "Not this time", state: "stopped" },
    ];
  }
  const seen = stage && stage !== "applied";
  if (stage === "shortlisted") {
    return [
      { label: "Sent",        state: "done" },
      { label: "Seen",        state: "done" },
      { label: "Shortlisted", state: "current" },
      { label: "Chat",        state: "todo" },
    ];
  }
  return [
    { label: "Sent",     state: "done" },
    // Not opened yet: waiting on "Seen". Opened: waiting on the decision.
    { label: seen ? "Seen" : "Not seen yet", state: seen ? "done" : "current" },
    { label: "Decision", state: seen ? "current" : "todo" },
    { label: "Chat",     state: "todo" },
  ];
}

export default function StatusStepper({ steps }) {
  const C = useThemedColors();

  const dot = (s) => {
    if (s.state === "done")    return { bg: C.primary, border: C.primary, icon: "checkmark", fg: C.onPrimary };
    if (s.state === "current") return { bg: C.card,    border: C.accent,  icon: null,        fg: C.accent };
    if (s.state === "stopped") return { bg: C.border,  border: C.border,  icon: "close",     fg: C.textMuted };
    return { bg: C.card, border: C.border, icon: null, fg: C.textMuted };
  };

  return (
    <View style={styles.row} accessible accessibilityLabel={steps.map(s => `${s.label}: ${s.state}`).join(", ")}>
      {steps.map((s, i) => {
        const d = dot(s);
        const lineDone = i < steps.length - 1 && steps[i + 1].state !== "todo";
        return (
          <View key={s.label} style={styles.step}>
            <View style={styles.track}>
              <View style={[styles.line, { backgroundColor: i === 0 ? "transparent" : (s.state === "todo" ? C.border : C.primary) }]} />
              <View style={[styles.dot, { backgroundColor: d.bg, borderColor: d.border }]}>
                {d.icon ? <Ionicons name={d.icon} size={10} color={d.fg} /> : null}
                {s.state === "current" ? <View style={[styles.pulse, { backgroundColor: C.accent }]} /> : null}
              </View>
              <View style={[styles.line, { backgroundColor: i === steps.length - 1 ? "transparent" : (lineDone ? C.primary : C.border) }]} />
            </View>
            <Text
              style={[
                styles.label,
                { color: s.state === "todo" ? C.textMuted : s.state === "current" ? C.accentText : C.textSecondary },
                s.state === "current" && styles.labelBold,
              ]}
              numberOfLines={1}
            >
              {s.label}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row:   { flexDirection: "row" },
  step:  { flex: 1, alignItems: "center" },
  track: { flexDirection: "row", alignItems: "center", width: "100%" },
  line:  { flex: 1, height: 2, borderRadius: 1 },
  dot: {
    width:          18,
    height:         18,
    borderRadius:   9,
    borderWidth:    2,
    alignItems:     "center",
    justifyContent: "center",
  },
  pulse:     { width: 6, height: 6, borderRadius: 3 },
  label:     { fontSize: 10.5, fontWeight: "700", marginTop: 5 },
  labelBold: { fontWeight: "900" },
});
