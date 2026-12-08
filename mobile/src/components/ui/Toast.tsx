import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import Animated, { FadeInDown, FadeOut } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTheme } from "@/theme";
import { Text } from "./Text";

type Tone = "default" | "crit";
type ToastApi = { show(message: string, tone?: Tone): void };

const ToastContext = createContext<ToastApi | null>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<{ id: number; message: string; tone: Tone } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const show = useCallback((message: string, tone: Tone = "default") => {
    if (timer.current) clearTimeout(timer.current);
    setToast({ id: Date.now(), message, tone });
    timer.current = setTimeout(() => setToast(null), 3000);
  }, []);
  const api = useMemo(() => ({ show }), [show]);
  return (
    <ToastContext.Provider value={api}>
      {children}
      {toast && <ToastView key={toast.id} message={toast.message} tone={toast.tone} />}
    </ToastContext.Provider>
  );
}

function ToastView({ message, tone }: { message: string; tone: Tone }) {
  const { c, overlayShadow } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View pointerEvents="none" style={[styles.layer, { bottom: insets.bottom + 88 }]}>
      <Animated.View
        entering={FadeInDown.duration(240)}
        exiting={FadeOut.duration(160)}
        accessibilityRole="alert"
        accessibilityLiveRegion="polite"
        style={[styles.toast, { backgroundColor: tone === "crit" ? c.crit : c.wall, boxShadow: overlayShadow }]}
      >
        <Text color={tone === "crit" ? "critInk" : "bg"} style={styles.text}>
          {message}
        </Text>
      </Animated.View>
    </View>
  );
}

export function useToast(): ToastApi {
  const api = useContext(ToastContext);
  if (!api) throw new Error("useToast must be used inside ToastProvider");
  return api;
}

const styles = StyleSheet.create({
  layer: { position: "absolute", left: 16, right: 16, alignItems: "center" },
  toast: { maxWidth: 560, width: "100%", paddingVertical: 14, paddingHorizontal: 16 },
  text: { fontFamily: "Archivo-600" },
});
