import { useFonts } from "expo-font";
import type { FontFamily } from "./type";

const files: Record<FontFamily, number> = {
  "Archivo-400": require("../../assets/fonts/Archivo-400.ttf"),
  "Archivo-600": require("../../assets/fonts/Archivo-600.ttf"),
  "Archivo-700": require("../../assets/fonts/Archivo-700.ttf"),
  "Archivo-750": require("../../assets/fonts/Archivo-750.ttf"),
  "Archivo-800": require("../../assets/fonts/Archivo-800.ttf"),
  "ArchivoCond-700": require("../../assets/fonts/ArchivoCond-700.ttf"),
  "ArchivoCond-800": require("../../assets/fonts/ArchivoCond-800.ttf"),
  "ArchivoXCond-800": require("../../assets/fonts/ArchivoXCond-800.ttf"),
  "ArchivoXCond-850": require("../../assets/fonts/ArchivoXCond-850.ttf"),
};

export function useAppFonts(): boolean {
  const [loaded] = useFonts(files);
  return loaded;
}
