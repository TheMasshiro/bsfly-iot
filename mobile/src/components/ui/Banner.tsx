import { StyleSheet, View } from "react-native";
import { useTheme } from "@/theme";
import { Icon, type IconName } from "./Icon";
import { Text } from "./Text";

export function Banner({ tone, message, icon }: { tone: "warn" | "crit"; message: string; icon?: IconName }) {
  const { c } = useTheme();
  const ink = tone === "crit" ? "critInk" : "warn";
  return (
    <View accessibilityRole="alert" accessibilityLiveRegion="polite" style={[styles.wrap, { backgroundColor: tone === "crit" ? c.crit : c.warnSoft }]}>
      {icon && <Icon name={icon} size={18} color={ink} />}
      <Text color={ink} style={styles.text}>
        {message}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 12, paddingHorizontal: 16 },
  text: { flex: 1, fontFamily: "Archivo-700", fontSize: 14, lineHeight: 19 },
});
