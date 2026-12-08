import { Pressable, StyleSheet, View, type PressableStateCallbackType } from "react-native";
import type { ReactNode } from "react";
import { useTheme } from "@/theme";
import { useKeyboardFocusMode } from "@/platform/focusVisible";
import { Icon, type IconName } from "./Icon";
import { Text } from "./Text";
import { focusRing, type WebPressState } from "./focusRing";

type Props = {
  label: string;
  detail?: ReactNode;
  icon?: IconName;
  checked: boolean;
  disabled?: boolean;
  first?: boolean;
  onChange: (next: boolean) => void;
};

export function SwitchRow({ label, detail, icon, checked, disabled, first, onChange }: Props) {
  const { c } = useTheme();
  return (
    <View style={[styles.row, !first && { borderTopWidth: 1, borderTopColor: c.border }]}>
      {icon && <Icon name={icon} size={20} color={checked ? "text" : "text3"} />}
      <View style={styles.text}>
        <Text style={styles.label}>{label}</Text>
        {detail &&
          (typeof detail === "string" ? (
            <Text variant="caption" color="text2" style={styles.detail}>
              {detail}
            </Text>
          ) : (
            detail
          ))}
      </View>
      <Toggle label={label} checked={checked} disabled={disabled} onChange={onChange} />
    </View>
  );
}

type ToggleProps = { label: string; checked: boolean; disabled?: boolean; onChange: (next: boolean) => void };

export function Toggle({ label, checked, disabled, onChange }: ToggleProps) {
  const { c } = useTheme();
  const keyboard = useKeyboardFocusMode();
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityLabel={label}
      accessibilityState={{ checked, disabled: !!disabled }}
      disabled={disabled}
      onPress={() => onChange(!checked)}
      hitSlop={11}
      style={(state: PressableStateCallbackType) => {
        const { focused } = state as WebPressState;
        return [styles.track, { backgroundColor: checked ? c.wall : c.borderStrong, opacity: disabled ? 0.5 : 1 }, focused && keyboard && focusRing(c)];
      }}
    >
      <View style={[styles.handle, { backgroundColor: checked ? c.bg : c.surface, alignSelf: checked ? "flex-end" : "flex-start" }]} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 14, minHeight: 60, paddingVertical: 8 },
  text: { flex: 1, minWidth: 0 },
  label: { fontFamily: "Archivo-700" },
  detail: { fontSize: 12, lineHeight: 16 },
  track: { width: 40, height: 22, padding: 3, justifyContent: "center" },
  handle: { width: 16, height: 16 },
});
