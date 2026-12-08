import { useState } from "react";
import { StyleSheet, View, type GestureResponderEvent, type LayoutChangeEvent } from "react-native";
import { useTheme } from "@/theme";
import { useKeyboardFocusMode } from "@/platform/focusVisible";
import { focusRing } from "./focusRing";

type Props = { value: number; min: number; max: number; step?: number; label: string; valueText: string; onChange(value: number): void };

const KNOB = 22;

export function Slider({ value, min, max, step = 1, label, valueText, onChange }: Props) {
  const { c } = useTheme();
  const keyboard = useKeyboardFocusMode();
  const [width, setWidth] = useState(0);
  const [focused, setFocused] = useState(false);
  const clamp = (v: number) => Math.min(max, Math.max(min, Math.round(v / step) * step));
  const set = (v: number) => {
    const next = clamp(v);
    if (next !== value) onChange(next);
  };
  const fromX = (e: GestureResponderEvent) => {
    if (width <= KNOB) return;
    set(min + ((e.nativeEvent.locationX - KNOB / 2) / (width - KNOB)) * (max - min));
  };
  const pct = (value - min) / (max - min || 1);
  const left = pct * Math.max(width - KNOB, 0);
  const keyProps = {
    tabIndex: 0,
    onFocus: () => setFocused(true),
    onBlur: () => setFocused(false),
    onKeyDown: (e: { key: string; preventDefault(): void }) => {
      const delta = { ArrowRight: step, ArrowUp: step, ArrowLeft: -step, ArrowDown: -step, PageUp: step * 5, PageDown: -step * 5 }[e.key];
      if (delta !== undefined) {
        e.preventDefault();
        set(value + delta);
      } else if (e.key === "Home") set(min);
      else if (e.key === "End") set(max);
    },
  } as object;

  return (
    <View
      {...keyProps}
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel={label}
      accessibilityValue={{ min, max, now: value, text: valueText }}
      accessibilityActions={[{ name: "increment" }, { name: "decrement" }]}
      onAccessibilityAction={(e) => set(value + (e.nativeEvent.actionName === "increment" ? step : -step))}
      onLayout={(e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width)}
      onStartShouldSetResponder={() => true}
      onResponderTerminationRequest={() => false}
      onResponderGrant={fromX}
      onResponderMove={fromX}
      style={[styles.root, focused && keyboard && focusRing(c)]}
    >
      <View style={[styles.track, { backgroundColor: c.borderStrong }]} />
      <View style={[styles.track, { right: undefined, width: left + KNOB / 2, backgroundColor: c.wall }]} />
      <View style={[styles.knob, { left, backgroundColor: c.wall }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { height: 44, justifyContent: "center", outlineStyle: "none" } as object,
  track: { position: "absolute", left: 0, right: 0, height: 3, pointerEvents: "none" } as object,
  knob: { position: "absolute", top: (44 - KNOB) / 2, width: KNOB, height: KNOB, pointerEvents: "none" } as object,
});
