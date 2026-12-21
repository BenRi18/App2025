// FrontEnd/components/JobBackdrop.js
// Renders a backdrop in one of two modes.
//
//   photo  — the profession's scene image, washed in the backdrop's own colour
//            and darkened towards the bottom so the title always reads.
//   motif  — the original: a deep colour field with the profession's icon
//            tiled across it at low opacity.
//
// Mode is chosen per backdrop: if its `image` key resolves to a bundled asset
// we use photo, otherwise we fall back to motif. That fallback is the whole
// safety net — delete an image file and that backdrop quietly returns to its
// icon field instead of rendering an empty box.
//
// Props are unchanged from the motif-only version, so JobCard and
// BackdropPicker need no edits.
import React, { useMemo } from "react";
import { View, StyleSheet, ImageBackground } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { getBackdrop } from "../constants/backdrops";
import { backdropImage } from "../constants/backdropImages";

const TILE = 52;      // spacing between motif glyphs
const GLYPH = 30;     // glyph size
const OPACITY = 0.08;

// Five stacked bands instead of a gradient: RN has no native gradient without
// a dependency, and flat bands cost nothing to render in a swipe deck.
// Values rise towards the bottom, where the title sits.
const SCRIM_BANDS = [0.10, 0.22, 0.38, 0.54, 0.68];

// Photo mode needs more vertical room than the motif did — the title sits at
// the bottom and the image needs space above it to actually read. Applied only
// to card-sized backdrops: pickers render thumbnails through this same
// component, and forcing 176px on those would blow the grid apart.
const PHOTO_MIN_HEIGHT = 176;
const CARD_HEIGHT_FLOOR = 120;

function Scrim({ tint }) {
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {SCRIM_BANDS.map((opacity, i) => (
        <View key={i} style={{ flex: 1, backgroundColor: tint, opacity }} />
      ))}
    </View>
  );
}

function Motif({ bd, width, height }) {
  const tiles = useMemo(() => {
    const cols = Math.ceil(width / TILE) + 1;
    const rows = Math.ceil(height / TILE) + 1;
    const out = [];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        out.push({
          key: `${r}-${c}`,
          // offset every other row so the grid doesn't read as a rigid lattice
          left: c * TILE + (r % 2 ? TILE / 2 : 0) - GLYPH / 2,
          top:  r * TILE - GLYPH / 2,
        });
      }
    }
    return out;
  }, [width, height, bd.id]);

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {tiles.map(t => (
        <Ionicons
          key={t.key}
          name={bd.icon}
          size={GLYPH}
          color={bd.ink}
          style={{
            position: "absolute",
            left: t.left,
            top: t.top,
            opacity: OPACITY,
            transform: [{ rotate: "-18deg" }],
          }}
        />
      ))}
    </View>
  );
}

export default function JobBackdrop({ backdropId, width = 400, height = 150, children, style }) {
  const bd = getBackdrop(backdropId);
  const source = backdropImage(bd.image);

  const strip = (
    <View style={[styles.strip, { backgroundColor: bd.accent }]} pointerEvents="none" />
  );

  if (source) {
    // A card-sized backdrop gets the taller photo layout; a thumbnail keeps
    // whatever size its caller asked for.
    const isCard = height >= CARD_HEIGHT_FLOOR;
    return (
      // The photo-mode overrides come AFTER `style` on purpose: callers that
      // still pass the old 150px header height get the taller photo layout
      // without needing an edit of their own.
      <View
        style={[
          styles.wrap,
          { backgroundColor: bd.bg },
          style,
          styles.photoAlign,
          isCard && { minHeight: PHOTO_MIN_HEIGHT },
        ]}
      >
        <ImageBackground
          source={source}
          resizeMode="cover"
          style={StyleSheet.absoluteFill}
          // bg behind the image covers the moment before it decodes, so the
          // card never flashes white mid-swipe
          imageStyle={{ backgroundColor: bd.bg }}
        />
        <Scrim tint={bd.bg} />
        {children}
        {strip}
      </View>
    );
  }

  return (
    <View style={[styles.wrap, { backgroundColor: bd.bg }, style]}>
      <Motif bd={bd} width={width} height={height} />
      {children}
      {strip}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap:       { overflow: "hidden", justifyContent: "flex-start" },
  // Title drops to the bottom of the frame, where the scrim is darkest.
  photoAlign: { justifyContent: "flex-end" },
  strip:      { position: "absolute", left: 0, right: 0, bottom: 0, height: 12 },
});
