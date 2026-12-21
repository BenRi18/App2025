// FrontEnd/context/ThemeContext.js
//
// Supplies the active palette to whatever asks for it.
//
// Deliberately NOT a rewrite of theme.js: 34 files import COLORS directly and
// rewriting all of them would be a week of risk for no visible gain. Instead
// this exposes the five identity colours, and the handful of high-visibility
// surfaces (profile, dashboard header, chips, tab bar, bloom) read them through
// useTheme(). Everything else keeps importing COLORS and looks exactly as it
// does today.
//
// Businesses are intentionally excluded — they stay on Atlantic teal. A hiring
// app where every employer picks their own interface colour stops looking like
// one product.
import React, { createContext, useContext, useMemo } from "react";
import { AuthContext } from "./AuthContext";
import { resolveTheme, DEFAULT_THEME, THEMES } from "../constants/themes";
import { dominantTrait } from "../components/TraitBloom";
import { COLORS } from "../theme";

const HOUSE = { key: DEFAULT_THEME, ...THEMES[DEFAULT_THEME] };

export const ThemeContext = createContext(HOUSE);

export default function ThemeProvider({ children }) {
  const { user, role } = useContext(AuthContext);

  const value = useMemo(() => {
    if (role === "business") return HOUSE;
    return resolveTheme(user?.theme, dominantTrait(user?.traits));
  }, [role, user?.theme, user?.traits]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

/**
 * The active palette. Always returns something usable, including outside the
 * provider, so a screen can be rendered in isolation without blowing up.
 */
export function useTheme() {
  return useContext(ThemeContext) ?? HOUSE;
}

/**
 * The full colour set with the theme's identity colours swapped in.
 * For screens that would rather destructure one object than two.
 */
export function useThemedColors() {
  const t = useTheme();
  return useMemo(() => ({
    ...COLORS,
    primary:      t.primary,
    primaryLight: t.primaryLight,
    primaryDark:  t.primaryDark,
    accent:       t.accent,
    accentLight:  t.accentLight,
  }), [t]);
}
