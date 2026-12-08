import { ActivityIndicator, Pressable, StyleSheet, View, type PressableStateCallbackType } from "react-native";
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring } from "react-native-reanimated";
import { useTheme } from "@/theme";
import { useKeyboardFocusMode } from "@/platform/focusVisible";
import { Icon, type IconName } from "./Icon";
import { Text } from "./Text";
import { focusRing, type WebPressState } from "./focusRing";

export type ButtonKind = "primary" | "outline" | "quiet" | "danger";

type Props = {
  kind?: ButtonKind;
  label: string;
  icon?: IconName;
  onPress(): void;
  disabled?: boolean;
  busy?: boolean;
  small?: boolean;
  block?: boolean;
  accessibilityLabel?: string;
};

export function Button({ kind = "primary", label, icon, onPress, disabled, busy, small, block, accessibilityLabel }: Props) {
  const { c } = useTheme();
  const keyboard = useKeyboardFocusMode();
  const off = !!(disabled || busy);
  const solid = kind === "primary" || kind === "danger";
  const fill = { primary: c.wall, outline: "transparent", quiet: "transparent", danger: c.crit }[kind];
  const ink = { primary: c.bg, outline: c.text, quiet: c.text, danger: c.critInk }[kind];
  const line = kind === "outline" ? c.borderStrong : fill;
  const reduce = useReducedMotion();
  const scale = useSharedValue(1);
  const pressStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }));
  const squeeze = (to: number) => {
    if (!reduce) scale.set(withSpring(to, { damping: 18, stiffness: 420 }));
  };

  return (
    <Animated.View style={[block ? styles.block : styles.hug, pressStyle]}>
    <Pressable
      onPressIn={() => squeeze(0.96)}
      onPressOut={() => squeeze(1)}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled: off, busy: !!busy }}
      disabled={off}
      onPress={onPress}
      style={(state: PressableStateCallbackType) => {
        const { pressed, hovered, focused } = state as WebPressState;
        const active = (pressed || hovered) && !off;
        return [
          styles.base,
          small && styles.small,
          block && styles.block,
          { backgroundColor: fill, borderColor: line },
          active && (solid ? { opacity: 0.86 } : { backgroundColor: c.surface2 }),
          off && { opacity: 0.5 },
          focused && keyboard && focusRing(c),
        ];
      }}
    >
      <View style={styles.row}>
        {busy ? <ActivityIndicator testID="button-spinner" size="small" color={ink} /> : icon && <Icon name={icon} size={18} tint={ink} />}
        <Text style={[styles.label, { color: ink }]} numberOfLines={1}>
          {label}
        </Text>
      </View>
    </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  base: { minHeight: 44, paddingHorizontal: 16, borderWidth: 1, justifyContent: "center", alignItems: "center", alignSelf: "stretch" },
  hug: { alignSelf: "flex-start" },
  small: { minHeight: 36, paddingHorizontal: 12 },
  block: { alignSelf: "stretch" },
  row: { flexDirection: "row", alignItems: "center", gap: 8 },
  label: { fontFamily: "Archivo-700", fontSize: 14, lineHeight: 18 },
});
