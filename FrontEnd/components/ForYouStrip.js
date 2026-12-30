// FrontEnd/components/ForYouStrip.js
//
// The top of the seeker's Dashboard: who they are, how ready their profile
// is, and the three numbers they care about. It replaces the old greeting,
// job-count pill, CV chip and quiz banner with one block of about the same
// height, so the deck keeps its room.
//
// The "next step" pill is the one nudge: whichever profile extra is still
// missing, in order of how much it helps matching. It disappears at 100%.
import React from "react";
import { View, Text, StyleSheet, TouchableOpacity } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import BloomAvatar from "./BloomAvatar";
import StrengthDial from "./StrengthDial";
import StatTile from "./StatTile";
import { useThemedColors } from "../context/ThemeContext";
import { profileStrength } from "../utils/profileStrength";
import { avatarUrl } from "../utils/format";
import { SPACING, RADIUS, TYPE } from "../theme";

function greeting() {
  const h = new Date().getHours();
  if (h < 12) return "Good morning";
  if (h < 19) return "Good afternoon";
  return "Good evening";
}

/**
 * @param me        the /auth/me profile (null while loading)
 * @param name      first name fallback before `me` arrives
 * @param stats     { nearby, applied, matches }
 * @param onStep    called with a step key: cv | quiz | shifts | photo | experience
 * @param onStat    called with a stat key: nearby | applied | matches
 */
export default function ForYouStrip({ me, name, stats = {}, onStep, onStat }) {
  const C = useThemedColors();
  const strength = profileStrength(me);
  const first = me?.name?.split(" ")[0] ?? name;

  return (
    <View style={styles.wrap}>
      <View style={styles.topRow}>
        <BloomAvatar
          traits={me?.traits}
          name={me?.name ?? name}
          photoUri={avatarUrl(me?.avatar_path)}
          size={44}
        />
        <View style={{ flex: 1 }}>
          <Text style={[styles.eyebrow, { color: C.primary }]} numberOfLines={1}>
            {greeting()}{first ? ` · ${first}` : ""}
          </Text>
          <Text style={[styles.title, { color: C.textPrimary }]} numberOfLines={1}>
            Find your next job.
          </Text>
        </View>
        {me ? <StrengthDial value={strength.value} size={48} /> : null}
      </View>

      <View style={styles.tiles}>
        <StatTile icon="location"        value={stats.nearby}  label="near you" onPress={onStat && (() => onStat("nearby"))} />
        <StatTile icon="paper-plane"     value={stats.applied} label="applied"  onPress={onStat && (() => onStat("applied"))} />
        <StatTile icon="heart"           value={stats.matches} label={stats.matches === 1 ? "match" : "matches"} tone="accent" onPress={onStat && (() => onStat("matches"))} />
      </View>

      {me && strength.next ? (
        <TouchableOpacity
          style={[styles.next, { backgroundColor: C.primaryLight }]}
          onPress={() => onStep?.(strength.next.key)}
          activeOpacity={0.85}
          accessibilityRole="button"
        >
          <Ionicons name={strength.next.icon} size={15} color={C.primary} />
          <Text style={[styles.nextText, { color: C.primaryDark }]} numberOfLines={1}>
            {strength.next.label}
          </Text>
          <Text style={[styles.nextGain, { color: C.primary }]}>
            +{Math.round(100 / strength.total)}%
          </Text>
          <Ionicons name="chevron-forward" size={15} color={C.primary} />
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap:    { paddingHorizontal: SPACING.md, paddingTop: SPACING.sm, gap: SPACING.sm },
  topRow:  { flexDirection: "row", alignItems: "center", gap: 12 },
  eyebrow: { ...TYPE.eyebrow, marginBottom: 2 },
  title:   { fontSize: 22, fontWeight: "900", letterSpacing: -0.5 },
  tiles:   { flexDirection: "row", gap: SPACING.sm },
  next: {
    flexDirection:     "row",
    alignItems:        "center",
    gap:               8,
    borderRadius:      RADIUS.full,
    paddingHorizontal: 14,
    paddingVertical:   8,
  },
  nextText: { flex: 1, fontSize: 13, fontWeight: "800" },
  nextGain: { fontSize: 11.5, fontWeight: "900" },
});
