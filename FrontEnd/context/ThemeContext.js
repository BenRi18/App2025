// FrontEnd/context/ThemeContext.js
//
// Supplies the active palette to whatever asks for it.
//
// Two independent choices make a palette:
//   • the theme — the user's pick, else the one their quiz earned (seekers
//     only: businesses always get Atlantic teal so employers look like one
//     product), and
//   • light or dark — the phone's setting, unless the user overrides it in
//     Appearance. That override lives on the device (AsyncStorage): it's a
//     per-phone preference, like the phone's own setting, so it needs no
//     server round trip and works before sign-in.
//
// Screens read colours with useThemedColors(); useTheme() adds the theme's
// name/key and the light/dark controls.
import React, { createContext, useContext, useEffect, useMemo, useState } from "react";
import { useColorScheme, StatusBar } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { AuthContext } from "./AuthContext";
import { resolveTheme, DEFAULT_THEME, THEMES, paletteFor } from "../constants/themes";
import { dominantTrait } from "../components/TraitBloom";
import { COLORS } from "../theme";

const APPEARANCE_KEY = "appearance";          // "system" | "light" | "dark"
export const APPEARANCES = ["system", "light", "dark"];

const houseTheme = { key: DEFAULT_THEME, ...THEMES[DEFAULT_THEME] };
const HOUSE = {
  ...houseTheme,
  colors: paletteFor(houseTheme, COLORS, false),
  dark: false,
  appearance: "system",
  setAppearance: () => {},
};

export const ThemeContext = createContext(HOUSE);

export default function ThemeProvider({ children }) {
  const { user, role } = useContext(AuthContext);
  const system = useColorScheme();               // "light" | "dark" | null
  const [appearance, setAppearanceState] = useState("system");

  useEffect(() => {
    AsyncStorage.getItem(APPEARANCE_KEY)
      .then(v => { if (APPEARANCES.includes(v)) setAppearanceState(v); })
      .catch(() => {});
  }, []);

  const setAppearance = (v) => {
    if (!APPEARANCES.includes(v)) return;
    setAppearanceState(v);
    AsyncStorage.setItem(APPEARANCE_KEY, v).catch(() => {});
  };

  const dark = appearance === "dark" || (appearance === "system" && system === "dark");

  const value = useMemo(() => {
    const theme = role === "business"
      ? houseTheme
      : resolveTheme(user?.theme, dominantTrait(user?.traits));
    const colors = paletteFor(theme, COLORS, dark);
    return {
      ...theme,
      // Identity colours at the top level too, for screens that read
      // theme.primary directly — already adjusted for dark mode
      primary: colors.primary, primaryLight: colors.primaryLight, primaryDark: colors.primaryDark,
      accent: colors.accent, accentLight: colors.accentLight,
      colors,
      dark,
      appearance,
      setAppearance,
    };
  }, [role, user?.theme, user?.traits, dark, appearance]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <ThemeContext.Provider value={value}>
      <StatusBar barStyle={dark ? "light-content" : "dark-content"} animated />
      {children}
    </ThemeContext.Provider>
  );
}

/**
 * The active theme plus light/dark controls. Always returns something usable,
 * including outside the provider, so a screen can render in isolation.
 */
export function useTheme() {
  return useContext(ThemeContext) ?? HOUSE;
}

/** The full colour set for the active theme and light/dark mode. */
export function useThemedColors() {
  return useTheme().colors;
}
