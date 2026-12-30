// FrontEnd/constants/themes.js
//
// Eight palettes, one per trait, plus the house Atlantic Light default.
//
// The hues come from TraitBloom's PALETTES so a person's theme and their bloom
// are visibly the same thing — the quiz picks the look, which is the point: the
// app personalises itself before the user ever opens a settings screen.
//
// Each theme only overrides the colours that carry identity. Surfaces, ink and
// state colours stay put, because a job app that recolours its error states is
// a job app nobody trusts. That also keeps this cheap: screens read these four
// or five values through useTheme() and everything else still comes from
// theme.js as before.

import { COLORS } from "../theme";

/**
 * primary      the working colour — headers, active tabs, primary buttons
 * primaryLight tinted backgrounds behind primary (chips, badges)
 * primaryDark  pressed states and deep accents
 * accent       the emotional colour — apply, match, celebrate
 * accentLight  tinted background behind accent
 */
export const THEMES = {
  atlantic: {
    name: "Atlantic", trait: null,
    primary: COLORS.primary, primaryLight: COLORS.primaryLight, primaryDark: COLORS.primaryDark,
    accent: COLORS.accent,   accentLight: COLORS.accentLight,
  },
  ember: {
    name: "Ember", trait: "energy",
    primary: "#C2502F", primaryLight: "#FBEAE3", primaryDark: "#8E3620",
    accent: "#E9C46A",  accentLight: "#FCF4E0",
  },
  bloom: {
    name: "Bloom", trait: "social",
    primary: "#B43E68", primaryLight: "#FBEAF0", primaryDark: "#842A4B",
    accent: "#F4A261",  accentLight: "#FDEEE0",
  },
  grove: {
    name: "Grove", trait: "teamwork",
    primary: "#15805C", primaryLight: "#E1F5EE", primaryDark: "#0C5940",
    accent: "#F2695C",  accentLight: "#FDEAE6",
  },
  harbour: {
    name: "Harbour", trait: "routine",
    primary: "#3B5C8A", primaryLight: "#E8EFF8", primaryDark: "#284063",
    accent: "#E9A23B",  accentLight: "#FBF0DB",
  },
  tide: {
    name: "Tide", trait: "responsibility",
    primary: COLORS.primary, primaryLight: COLORS.primaryLight, primaryDark: COLORS.primaryDark,
    accent: "#3E8C9E",  accentLight: "#E2F1F5",
  },
  violet: {
    name: "Violet", trait: "creativity",
    primary: "#6358C4", primaryLight: "#EEEDFE", primaryDark: "#443B93",
    accent: "#ED93B1",  accentLight: "#FBEAF0",
  },
  meadow: {
    name: "Meadow", trait: "outdoors",
    primary: "#4F7D1C", primaryLight: "#EAF3DE", primaryDark: "#375812",
    accent: "#F4B942",  accentLight: "#FCF2DC",
  },
  amber: {
    name: "Amber", trait: "pressure",
    primary: "#9A5E0F", primaryLight: "#FAEEDA", primaryDark: "#6E420A",
    accent: "#2C8FA3",  accentLight: "#E2F1F5",
  },
};

export const DEFAULT_THEME = "atlantic";

/** Ordered list for the picker — house palette first, then the trait ones. */
export const THEME_LIST = Object.entries(THEMES)
  .map(([key, t]) => ({ key, ...t }))
  .sort((a, b) => (a.key === DEFAULT_THEME ? -1 : b.key === DEFAULT_THEME ? 1 : 0));

const BY_TRAIT = Object.fromEntries(
  Object.entries(THEMES).filter(([, t]) => t.trait).map(([key, t]) => [t.trait, key])
);

/** The theme a person gets before they ever choose one: the one their quiz earned. */
export function themeKeyForTrait(trait) {
  return BY_TRAIT[trait] ?? DEFAULT_THEME;
}

/**
 * Resolve the palette to use.
 * An explicit choice always wins; otherwise the dominant trait decides; and
 * with no quiz answers yet, the house palette.
 */
export function resolveTheme(themeKey, dominant) {
  if (themeKey && THEMES[themeKey]) return { key: themeKey, ...THEMES[themeKey] };
  const byTrait = themeKeyForTrait(dominant);
  return { key: byTrait, ...THEMES[byTrait] };
}

// ─── Dark mode ────────────────────────────────────────────────────────────────
// Surfaces are shared; each theme's identity colours are lightened just
// enough to read on them (WCAG 4.5:1 against the card colour, computed — not
// eyeballed). Text on a primary/accent fill picks white or near-black,
// whichever is more readable, so e.g. Ember's yellow accent gets dark text.

const hexToRgb = (h) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
const rgbToHex = (c) => "#" + c.map(v => Math.round(Math.max(0, Math.min(1, v)) * 255).toString(16).padStart(2, "0")).join("").toUpperCase();
export const mix = (a, b, t) => { const A = hexToRgb(a), B = hexToRgb(b); return rgbToHex(A.map((v, i) => v * (1 - t) + B[i] * t)); };
const luminance = (h) => {
  const f = v => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  const [r, g, b] = hexToRgb(h).map(f);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
export const contrast = (a, b) => {
  const [x, y] = [luminance(a), luminance(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
};
/** Lighten `c` toward white until it reaches `ratio` against `bg`. */
const liftFor = (c, bg, ratio = 4.6) => {
  let out = c;
  for (let t = 0; contrast(out, bg) < ratio && t <= 0.9; t += 0.02) out = mix(c, "#FFFFFF", t);
  return out;
};
/** Darken `c` toward black until it reaches `ratio` against `bg`. */
const sinkFor = (c, bg, ratio = 4.5) => {
  let out = c;
  for (let t = 0; contrast(out, bg) < ratio && t <= 0.9; t += 0.02) out = mix(c, "#000000", t);
  return out;
};
/** White or ink, whichever reads better on `fill`. */
export const textOn = (fill, ink = "#10201F") => (contrast("#FFFFFF", fill) >= contrast(ink, fill) ? "#FFFFFF" : ink);

export const DARK_SURFACES = {
  background:    "#0E1718",
  card:          "#162224",
  textPrimary:   "#E8F0EF",
  textSecondary: "#A7B9B8",
  textMuted:     "#7F9695",
  border:        "#24363A",
  success:       "#3CC48C",
  danger:        "#F07A6B",
  warning:       "#F0B65A",
  info:          "#5BB4C6",
  sun:           "#F4B942",
};

/** The full colour set for a theme, light or dark. */
export function paletteFor(theme, base, dark) {
  if (!dark) {
    return {
      ...base,
      primary: theme.primary, primaryLight: theme.primaryLight, primaryDark: theme.primaryDark,
      accent: theme.accent, accentLight: theme.accentLight,
      onPrimary: textOn(theme.primary), onAccent: textOn(theme.accent),
      // Accent as TEXT (not fill): e.g. Ember's yellow is unreadable on white
      accentText: sinkFor(theme.accent, base.card),
      onDanger: textOn(base.danger),
      onSuccess: textOn(base.success),
      successText: sinkFor(base.success, base.successLight),
      dark: false,
    };
  }
  const S = DARK_SURFACES;
  const primary = liftFor(theme.primary, S.card);
  const accent  = liftFor(theme.accent, S.card);
  return {
    ...base,
    ...S,
    primary,
    primaryLight: mix(S.card, primary, 0.2),    // tinted surface behind primary
    primaryDark:  mix(primary, "#FFFFFF", 0.45), // used as text on primaryLight
    accent,
    accentLight:  mix(S.card, accent, 0.2),
    successLight: mix(S.card, S.success, 0.2),
    dangerLight:  mix(S.card, S.danger, 0.2),
    warningLight: mix(S.card, S.warning, 0.2),
    infoLight:    mix(S.card, S.info, 0.2),
    sunLight:     mix(S.card, S.sun, 0.2),
    onPrimary: textOn(primary, S.background),
    onAccent:  textOn(accent, S.background),
    accentText: accent,
    onDanger:  textOn(S.danger, S.background),
    onSuccess: textOn(S.success, S.background),
    successText: S.success,
    dark: true,
  };
}

