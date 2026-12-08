import { Pressable, StyleSheet, View, type PressableStateCallbackType } from "react-native";
import { useTheme } from "@/theme";
import { Icon, Text, focusRing, type WebPressState } from "@/components/ui";
import { useKeyboardFocusMode } from "@/platform/focusVisible";

type Props = { checked: boolean; onChange(next: boolean): void; label: string; helper?: string; error?: string };

export function Checkbox({ checked, onChange, label, helper, error }: Props) {
  const { c } = useTheme();
  const keyboard = useKeyboardFocusMode();
  return (
    <View style={styles.wrap}>
      <Pressable
        accessibilityRole="checkbox"
        accessibilityState={{ checked }}
        accessibilityLabel={label}
        onPress={() => onChange(!checked)}
        style={(s: PressableStateCallbackType) => [styles.row, (s as WebPressState).focused && keyboard && focusRing(c)]}
      >
        <View style={[styles.box, { borderColor: checked ? c.accent : error ? c.crit : c.borderStrong, backgroundColor: checked ? c.accent : "transparent" }]}>
          {checked && <Icon name="checkmark" size={16} color="accentInk" />}
        </View>
        <Text style={styles.label}>{label}</Text>
      </Pressable>
      {(error || helper) && (
        <Text variant="caption" style={[styles.helper, { color: error ? c.crit : c.text2 }]}>
          {error ?? helper}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 6 },
  row: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 44 },
  box: { width: 22, height: 22, borderWidth: 2, alignItems: "center", justifyContent: "center" },
  label: { flex: 1, fontFamily: "Archivo-600" },
  helper: { marginLeft: 34, fontSize: 12 },
});
