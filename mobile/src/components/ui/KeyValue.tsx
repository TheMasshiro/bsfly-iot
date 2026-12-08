import { StyleSheet, View } from "react-native";
import type { ReactNode } from "react";
import { useTheme } from "@/theme";
import { Text } from "./Text";

export function KeyValue({ rows }: { rows: [label: string, value: ReactNode][] }) {
  const { c } = useTheme();
  return (
    <View>
      {rows.map(([label, value]) => (
        <View key={label} style={[styles.row, { borderTopColor: c.border }]}>
          <Text variant="caption" color="text2" style={styles.label}>
            {label}
          </Text>
          {typeof value === "string" || typeof value === "number" ? (
            <Text tabular variant="caption" style={styles.value}>
              {value}
            </Text>
          ) : (
            value
          )}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "baseline", paddingVertical: 9, borderTopWidth: 1 },
  label: { paddingRight: 16 },
  value: { flex: 1, textAlign: "right" },
});
