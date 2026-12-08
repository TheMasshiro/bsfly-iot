import { StyleSheet, View, type DimensionValue } from "react-native";
import { useTheme } from "@/theme";

type Variant = "card" | "list" | "graph" | "text";

function Block({ w, h }: { w: DimensionValue; h: number }) {
  const { c } = useTheme();
  return <View style={{ width: w, height: h, backgroundColor: c.surface2 }} />;
}

export function Skeleton({ variant = "card", count = 1 }: { variant?: Variant; count?: number }) {
  const { c } = useTheme();
  return (
    <View accessibilityLabel="Loading" accessibilityRole="progressbar">
      {Array.from({ length: count }, (_, i) => {
        if (variant === "list")
          return (
            <View key={i} style={[styles.list, { borderBottomColor: c.border }]}>
              <Block w={40} h={40} />
              <View style={styles.col}>
                <Block w="70%" h={16} />
                <Block w="50%" h={12} />
              </View>
            </View>
          );
        if (variant === "graph")
          return (
            <View key={i} style={styles.graph}>
              <Block w="100%" h={200} />
            </View>
          );
        if (variant === "text")
          return (
            <View key={i} style={styles.text}>
              <Block w="100%" h={16} />
            </View>
          );
        return (
          <View key={i} style={[styles.card, { borderTopColor: c.wall }]}>
            <View style={styles.head}>
              <Block w={40} h={40} />
              <View style={styles.col}>
                <Block w="60%" h={16} />
                <Block w="40%" h={12} />
              </View>
            </View>
            <View style={styles.value}>
              <Block w="50%" h={32} />
            </View>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { paddingVertical: 14, borderTopWidth: 1, marginBottom: 12 },
  head: { flexDirection: "row", alignItems: "center", gap: 12, marginBottom: 16 },
  col: { flex: 1, gap: 6 },
  value: { alignItems: "flex-end" },
  list: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 12, borderBottomWidth: 1 },
  graph: { paddingVertical: 16 },
  text: { marginBottom: 8 },
});
