import { StyleSheet, View } from "react-native";
import type { ReactNode } from "react";
import { useTheme } from "@/theme";
import type { Status } from "@/lib/status";
import { Text } from "./Text";

export function StatusPill({ status, plain, children }: { status: Status; plain?: boolean; children: ReactNode }) {
  const { c } = useTheme();
  const look = {
    ok: { bg: "transparent", line: "transparent", ink: c.text2, bare: true },
    warn: { bg: c.warnSoft, line: c.warn, ink: c.warn, bare: false },
    crit: { bg: c.crit, line: c.crit, ink: c.critInk, bare: false },
    idle: { bg: "transparent", line: c.text3, ink: c.text3, bare: false },
  }[status];
  const bare = plain || look.bare;
  const fg = plain && status === "crit" ? c.crit : look.ink;
  return (
    <View style={[styles.pill, bare ? styles.bare : { backgroundColor: look.bg, borderColor: look.line }]}>
      <Text variant="label" style={[styles.text, { color: fg }]} numberOfLines={1}>
        {typeof children === "string" ? children.toUpperCase() : children}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: { height: 22, paddingHorizontal: 7, borderWidth: 1, justifyContent: "center", alignSelf: "flex-start" },
  bare: { paddingHorizontal: 0, borderColor: "transparent", backgroundColor: "transparent" },
  text: { letterSpacing: 0.44 },
});
