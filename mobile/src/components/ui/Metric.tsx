import { StyleSheet, View, useWindowDimensions } from "react-native";
import type { ReactNode } from "react";
import { useTheme } from "@/theme";
import type { Status } from "@/lib/status";
import { Icon, type IconName } from "./Icon";
import { StatusPill } from "./StatusPill";
import { Text } from "./Text";

type Props = {
  label: string;
  value: number | null | undefined;
  unit?: string;
  digits?: number;
  icon?: IconName;
  status?: Status;
  statusLabel?: string;
  hint?: ReactNode;
};

export function Metric({ label, value, unit, digits = 1, icon, status = "idle", statusLabel, hint }: Props) {
  const { c } = useTheme();
  const { width } = useWindowDimensions();
  const has = typeof value === "number" && Number.isFinite(value);
  const tone = !has ? c.text3 : status === "warn" ? c.warn : status === "crit" ? c.crit : c.text;
  const size = width < 768 ? 26 : 30;
  return (
    <View accessible accessibilityLabel={`${label}: ${has ? value : "no data"} ${unit ?? ""}`.trim()} style={[styles.metric, { borderTopColor: c.border }]}>
      <View style={styles.top}>
        <View style={styles.labelRow}>
          {icon && <Icon name={icon} size={16} color="text3" />}
          <Text variant="caption" color="text2" numberOfLines={1}>
            {label}
          </Text>
        </View>
        {statusLabel && <StatusPill status={status}>{statusLabel}</StatusPill>}
      </View>
      <View style={styles.valueRow}>
        <Text tabular numberOfLines={1} style={{ fontFamily: "Archivo-750", fontSize: size, lineHeight: size * 1.05, letterSpacing: -0.02 * size, color: tone }}>
          {has ? (value as number).toFixed(digits) : "—"}
        </Text>
        {unit && (
          <Text variant="caption" color="text2">
            {unit}
          </Text>
        )}
      </View>
      {hint &&
        (typeof hint === "string" ? (
          <Text variant="caption" color="text2" style={styles.hint}>
            {hint}
          </Text>
        ) : (
          hint
        ))}
    </View>
  );
}

const styles = StyleSheet.create({
  metric: { gap: 4, paddingVertical: 12, borderTopWidth: 1, minWidth: 0 },
  top: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  labelRow: { flexDirection: "row", alignItems: "center", gap: 6, flexShrink: 1 },
  valueRow: { flexDirection: "row", alignItems: "baseline", gap: 4 },
  hint: { fontSize: 12, lineHeight: 16 },
});
