import { useState } from "react";
import { StyleSheet, TextInput, View, type TextInputProps } from "react-native";
import { useTheme } from "@/theme";
import { Text } from "./Text";

type Props = Omit<TextInputProps, "style" | "onChange"> & { label: string; error?: string; onChangeText(value: string): void };

export function TextField({ label, error, ...input }: Props) {
  const { c } = useTheme();
  const [focused, setFocused] = useState(false);
  return (
    <View style={styles.field}>
      <Text variant="caption" style={styles.label}>
        {label}
      </Text>
      <TextInput
        {...input}
        accessibilityLabel={label}
        aria-invalid={!!error}
        placeholderTextColor={c.text3}
        onFocus={(e) => {
          setFocused(true);
          input.onFocus?.(e);
        }}
        onBlur={(e) => {
          setFocused(false);
          input.onBlur?.(e);
        }}
        style={[
          styles.input,
          { backgroundColor: c.surface, color: c.text, borderColor: error ? c.crit : focused ? c.accent : c.borderStrong },
          (focused || !!error) && { borderWidth: 2, paddingHorizontal: 11 },
        ]}
      />
      {error && (
        <Text accessibilityRole="alert" style={[styles.error, { color: c.crit }]}>
          {error}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  field: { gap: 6 },
  label: { fontFamily: "Archivo-700" },
  input: { minHeight: 48, paddingHorizontal: 12, borderWidth: 1, fontFamily: "Archivo-400", fontSize: 16, fontVariant: ["tabular-nums"], outlineStyle: "none" } as object,
  error: { fontFamily: "Archivo-700", fontSize: 13, lineHeight: 17 },
});
