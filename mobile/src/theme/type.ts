import { useMemo } from "react";
import { useWindowDimensions } from "react-native";

export type FontFamily =
  | "Archivo-400"
  | "Archivo-600"
  | "Archivo-700"
  | "Archivo-750"
  | "Archivo-800"
  | "ArchivoCond-700"
  | "ArchivoCond-800"
  | "ArchivoXCond-800"
  | "ArchivoXCond-850";

export type TypeStyle = {
  family: FontFamily;
  size: number;
  weight: number;
  lineHeight: number;
  letterSpacing: number;
};

export type TypeStyles = {
  display: TypeStyle;
  headline: TypeStyle;
  section: TypeStyle;
  title: TypeStyle;
  reading: TypeStyle;
  body: TypeStyle;
  caption: TypeStyle;
  label: TypeStyle;
};

export function buildType(displaySize: number): TypeStyles {
  return {
    display: { family: "ArchivoXCond-850", size: displaySize, weight: 850, lineHeight: 0.92 * displaySize, letterSpacing: -0.02 * displaySize },
    headline: { family: "ArchivoCond-800", size: 40, weight: 800, lineHeight: 38, letterSpacing: -0.8 },
    section: { family: "ArchivoXCond-850", size: 26, weight: 850, lineHeight: 26, letterSpacing: -0.26 },
    title: { family: "ArchivoCond-800", size: 17, weight: 800, lineHeight: 19.55, letterSpacing: 0 },
    reading: { family: "Archivo-800", size: 32, weight: 800, lineHeight: 32, letterSpacing: -0.96 },
    body: { family: "Archivo-400", size: 15, weight: 400, lineHeight: 21.75, letterSpacing: 0 },
    caption: { family: "Archivo-600", size: 13, weight: 600, lineHeight: 16.9, letterSpacing: 0 },
    label: { family: "ArchivoCond-700", size: 11, weight: 700, lineHeight: 13.2, letterSpacing: 0.55 },
  };
}

export function useType(): TypeStyles {
  const { width } = useWindowDimensions();
  const displaySize = Math.min(76, Math.max(40, 0.12 * width));
  return useMemo(() => buildType(displaySize), [displaySize]);
}
