import { Pressable, StyleSheet, View, type PressableStateCallbackType } from "react-native";
import { useTheme } from "@/theme";
import { useKeyboardFocusMode } from "@/platform/focusVisible";
import { Text } from "./Text";
import { focusRing, type WebPressState } from "./focusRing";

type Props<T extends string> = {
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
  label: string;
  block?: boolean;
  disabled?: boolean;
};

export function Segmented<T extends string>({ value, options, onChange, label, block, disabled }: Props<T>) {
  const { c } = useTheme();
  const keyboard = useKeyboardFocusMode();
  return (
    <View accessibilityRole="tablist" accessibilityLabel={label} style={[styles.group, { borderColor: c.wall }, block ? styles.block : styles.inline]}>
      {options.map((o, i) => {
        const on = o.value === value;
        return (
          <Pressable
            key={o.value}
            accessibilityRole="tab"
            accessibilityLabel={o.label}
            accessibilityState={{ selected: on, disabled: !!disabled }}
            disabled={disabled}
            onPress={() => !on && onChange(o.value)}
            style={(state: PressableStateCallbackType) => {
              const { hovered, focused } = state as WebPressState;
              return [
                styles.option,
                i > 0 && { borderLeftWidth: 1, borderLeftColor: c.wall },
                hovered && !on && !disabled && { backgroundColor: c.surface2 },
                on && { backgroundColor: disabled ? c.surface2 : c.accentSoft },
                focused && keyboard && focusRing(c),
              ];
            }}
          >
            <Text
              variant="caption"
              numberOfLines={1}
              style={{ fontFamily: on ? "Archivo-800" : "Archivo-700", color: disabled ? (on ? c.text2 : c.text3) : on ? c.accent : c.text }}
            >
              {o.label}
            </Text>
            {on && <View style={[styles.bar, { backgroundColor: disabled ? c.borderStrong : c.accent }]} />}
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  group: { flexDirection: "row", borderWidth: 1 },
  inline: { alignSelf: "flex-start" },
  block: { alignSelf: "stretch" },
  option: { flexGrow: 1, flexBasis: 0, minHeight: 40, paddingHorizontal: 16, alignItems: "center", justifyContent: "center" },
  bar: { position: "absolute", left: 0, right: 0, bottom: 0, height: 3 },
});
