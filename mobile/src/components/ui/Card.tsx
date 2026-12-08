import { StyleSheet, View } from "react-native";
import type { ReactNode } from "react";
import { useTheme } from "@/theme";
import { Text } from "./Text";

type Props = { title?: ReactNode; action?: ReactNode; flush?: boolean; children: ReactNode };

export function Card({ title, action, flush, children }: Props) {
  const { c } = useTheme();
  return (
    <View style={[styles.card, { borderTopColor: c.wall }]}>
      {(title || action) && (
        <View style={styles.head}>
          {typeof title === "string" ? (
            <Text variant="title" accessibilityRole="header" style={styles.title}>
              {title}
            </Text>
          ) : (
            title
          )}
          {action}
        </View>
      )}
      <View style={{ paddingTop: flush ? 8 : 14 }}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { minWidth: 0, borderTopWidth: 1 },
  head: { flexDirection: "row", alignItems: "baseline", justifyContent: "space-between", gap: 12, paddingTop: 12 },
  title: { flexShrink: 1 },
});
