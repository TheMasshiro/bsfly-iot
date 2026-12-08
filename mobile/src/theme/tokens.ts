import { Easing } from "react-native-reanimated";

export type Palette = {
  bg: string;
  surface: string;
  surface2: string;
  border: string;
  borderStrong: string;
  wall: string;
  text: string;
  text2: string;
  text3: string;
  accent: string;
  accentInk: string;
  accentSoft: string;
  substrate: string;
  substrateBg: string;
  brand: string;
  brandInk: string;
  ok: string;
  okSoft: string;
  warn: string;
  warnLine: string;
  warnSoft: string;
  crit: string;
  critInk: string;
  critSoft: string;
  idle: string;
  idleSoft: string;
};

const light: Palette = {
  bg: "#eef1f2",
  surface: "#ffffff",
  surface2: "#e7e9e7",
  border: "#cdd2d4",
  borderStrong: "#8f989e",
  wall: "#15191c",
  text: "#15191c",
  text2: "#49535a",
  text3: "#5f6a72",
  accent: "#1f5fd1",
  accentInk: "#ffffff",
  accentSoft: "#dfe8fa",
  substrate: "#a47a3a",
  substrateBg: "#efe4cf",
  brand: "#2e6b3a",
  brandInk: "#ffffff",
  ok: "#15191c",
  okSoft: "#e7e9e7",
  warn: "#8f5a00",
  warnLine: "#d39a1c",
  warnSoft: "#f6ead0",
  crit: "#c4321d",
  critInk: "#ffffff",
  critSoft: "#fae3de",
  idle: "#8f989e",
  idleSoft: "#e7e9e7",
};

const dark: Palette = {
  bg: "#121518",
  surface: "#181c20",
  surface2: "#1f2429",
  border: "#2b3238",
  borderStrong: "#4a535b",
  wall: "#e3e7e9",
  text: "#e3e7e9",
  text2: "#a3acb3",
  text3: "#89939b",
  accent: "#7fb0ff",
  accentInk: "#0a1830",
  accentSoft: "#1a2740",
  substrate: "#c9a46a",
  substrateBg: "#251f15",
  brand: "#7cc487",
  brandInk: "#0c1a10",
  ok: "#e3e7e9",
  okSoft: "#1f2429",
  warn: "#f2b440",
  warnLine: "#f2b440",
  warnSoft: "#30250e",
  crit: "#ff5d45",
  critInk: "#1a0603",
  critSoft: "#381611",
  idle: "#6b757d",
  idleSoft: "#1f2429",
};

export const tokens = {
  light,
  dark,
  overlayShadow: {
    light: "0 12px 32px rgba(21, 25, 28, 0.18), 0 2px 6px rgba(21, 25, 28, 0.08)",
    dark: "0 16px 40px rgba(0, 0, 0, 0.5), 0 2px 8px rgba(0, 0, 0, 0.3)",
  },
  space: { hair: 4, xs: 8, sm: 12, md: 16, lg: 28, xl: 40 },
  wallWidth: 3,
  sidebar: 240,
  rail: 76,
  pageMax: 1280,
  ease: Easing.bezier(0.16, 1, 0.3, 1),
} as const;

export type ThemeMode = "light" | "dark";
