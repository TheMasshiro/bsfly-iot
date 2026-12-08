import { useSyncExternalStore } from "react";
import { Platform } from "react-native";

let keyboard = false;
const listeners = new Set<() => void>();
const set = (next: boolean) => {
  if (next === keyboard) return;
  keyboard = next;
  listeners.forEach((l) => l());
};

if (Platform.OS === "web" && typeof document !== "undefined") {
  document.addEventListener("keydown", (e) => {
    if (e.key === "Tab" || e.key.startsWith("Arrow")) set(true);
  }, true);
  document.addEventListener("pointerdown", () => set(false), true);
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
};

export function useKeyboardFocusMode(): boolean {
  return useSyncExternalStore(subscribe, () => keyboard, () => false);
}
