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
