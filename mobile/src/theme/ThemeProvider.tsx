import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { useColorScheme } from "react-native";
import { StatusBar } from "expo-status-bar";
import * as SystemUI from "expo-system-ui";
import { storage } from "../platform/storage";
import { tokens, type Palette, type ThemeMode } from "./tokens";
import { useType, type TypeStyles } from "./type";

export type ThemePref = "light" | "dark" | "system";

const KEY = "bsfly-theme";

type ThemeValue = {
  pref: ThemePref;
  mode: ThemeMode;
  setPref(p: ThemePref): void;
  c: Palette;
  t: TypeStyles;
  overlayShadow: string;
};

const ThemeContext = createContext<ThemeValue | null>(null);

function readPref(): ThemePref {
  const saved = storage.getItem(KEY);
  return saved === "light" || saved === "dark" || saved === "system" ? saved : "system";
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const scheme = useColorScheme();
  const [pref, setPrefState] = useState<ThemePref>(readPref);
  const mode: ThemeMode = pref === "system" ? (scheme === "dark" ? "dark" : "light") : pref;
  const c = tokens[mode];
  const t = useType();

  const setPref = useCallback((p: ThemePref) => {
    setPrefState(p);
    storage.setItem(KEY, p);
  }, []);

  useEffect(() => {
    Promise.resolve()
      .then(() => SystemUI.setBackgroundColorAsync(c.bg))
      .catch(() => undefined);
  }, [c.bg]);

  const value = useMemo<ThemeValue>(
    () => ({ pref, mode, setPref, c, t, overlayShadow: tokens.overlayShadow[mode] }),
    [pref, mode, setPref, c, t],
  );

  return (
    <ThemeContext.Provider value={value}>
      <StatusBar style={mode === "dark" ? "light" : "dark"} />
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme(): ThemeValue {
  const value = useContext(ThemeContext);
  if (!value) throw new Error("useTheme must be used inside ThemeProvider");
  return value;
}
