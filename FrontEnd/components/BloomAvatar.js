// FrontEnd/components/BloomAvatar.js
//
// The user's trait bloom, used as their avatar.
//
// Why not initials: initials say nothing and look like every other app. The
// bloom is generated from their own quiz answers, so it's unique to them,
// it's already built, and it makes the quiz visibly worth having done.
//
// Falls back to initials when there are no traits yet — a new account
// shouldn't show an empty circle, and the fallback doubles as a nudge.
import React, { useMemo } from "react";
import { View, Text, StyleSheet, Image } from "react-native";
import TraitBloom from "./TraitBloom";
import { COLORS, RADIUS } from "../theme";
import { useThemedColors } from "../context/ThemeContext";

function initialsOf(name) {
  if (!name) return "?";
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("") || "?";
}

/**
 * @param traits    trait vector — when present, the bloom is drawn
 * @param name      used for the initials fallback
 * @param photoUri  an uploaded avatar, which always wins when present
 * @param size      outer diameter
 * @param ring      draw a hairline ring (useful on coloured headers)
 */
export default function BloomAvatar({
  traits, name, photoUri, size = 44, ring = false, style,
}) {
  const COLORS = useThemedColors();
  const styles = useMemo(() => makeStyles(COLORS), [COLORS]);
  const box = {
    width:           size,
    height:          size,
    borderRadius:    size / 2,
    alignItems:      "center",
    justifyContent:  "center",
    overflow:        "hidden",
    backgroundColor: COLORS.primaryLight,
    ...(ring ? { borderWidth: 2, borderColor: COLORS.card } : null),
  };

  if (photoUri) {
    return (
      <View style={[box, style]}>
        <Image source={{ uri: photoUri }} style={{ width: size, height: size }} resizeMode="cover" />
      </View>
    );
  }

  const hasTraits = traits && Object.keys(traits).length > 0;

  return (
    <View style={[box, style]}>
      {hasTraits
        // Slightly larger than the circle so the petals reach the edge rather
        // than floating in the middle of it.
        ? <TraitBloom traits={traits} size={size * 1.06} />
        : (
          <Text style={[styles.initials, { fontSize: Math.max(11, size * 0.36) }]}>
            {initialsOf(name)}
          </Text>
        )}
    </View>
  );
}

const makeStyles = (COLORS) => StyleSheet.create({
  initials: {
    color:      COLORS.primary,
    fontWeight: "700",
    letterSpacing: 0.5,
  },
});

export { initialsOf };
