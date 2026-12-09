import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ActivityIndicator, StyleSheet, View, useWindowDimensions } from "react-native";
import Svg, { Line } from "react-native-svg";
import { useTheme } from "@/theme";
import { StatusPill, Text, useToast } from "@/components/ui";
import { useDevice } from "@/context/DeviceContext";
import { useLifeCycle } from "@/context/LifeCycleContext";
import { useOnlineStatus } from "@/hooks/useOnlineStatus";
import { offlineService } from "@/services/offline/OfflineService";
import { actuatorService } from "@/services/socket/socket";
import { api, withToken } from "@/utils/api";
import type { Status } from "@/lib/status";
import { LineChart } from "./LineChart";
import type { ChartPoint } from "./scales";

export interface GraphProps {
  sensorType: string;
  upperLimit: number;
  lowerLimit: number;
  warningLimit: number;
  unit: string;
}

const SENSOR_KEY_MAP: Record<string, string> = {
  temperature: "temperature",
  humidity: "humidity",
  moisture: "moisture",
  leftsubstrate: "leftSubstrate",
  centersubstrate: "centerSubstrate",
  rightsubstrate: "rightSubstrate",
  ammonia: "ammonia",
};

const DISPLAY_TITLE_MAP: Record<string, string> = {
  temperature: "Temperature",
  humidity: "Humidity",
  moisture: "Substrate moisture",
  leftsubstrate: "Left substrate",
  centersubstrate: "Center substrate",
  rightsubstrate: "Right substrate",
  ammonia: "Ammonia",
};

const keyOf = (sensorType: string) => sensorType.toLowerCase().replace(/\s+/g, "");
const isSubstrate = (sensorType: string) => ["moisture", "leftsubstrate", "centersubstrate", "rightsubstrate"].includes(keyOf(sensorType));
export const formatGraphValue = (sensorType: string, value: number) => (isSubstrate(sensorType) ? Math.round(value).toString() : value.toFixed(1));
const hourLabel = (d: Date) => d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", hour12: false });
const stamp = () => Date.now();
const roundFor = (sensorType: string, v: number) => (isSubstrate(sensorType) ? Math.round(v) : Math.round(v * 100) / 100);
const withCurrent = (points: ChartPoint[], value: number) => {
  const hour = new Date(stamp());
  hour.setMinutes(0, 0, 0);
  const label = hourLabel(hour);
  const at = points.findIndex((p) => p.time === label);
  return at >= 0 ? points.map((p, i) => (i === at ? { ...p, value } : p)) : [...points, { time: label, value }];
};

export function Graph({ sensorType, upperLimit, lowerLimit, warningLimit, unit }: GraphProps) {
  const { c } = useTheme();
  const toast = useToast();
  const { width } = useWindowDimensions();
  const { currentDevice, getToken } = useDevice();
  const { stage } = useLifeCycle();
  const online = useOnlineStatus();
  const deviceId = currentDevice?._id;
  const deviceOffline = currentDevice?.status === "offline";
  const sensorKey = SENSOR_KEY_MAP[keyOf(sensorType)] ?? "temperature";
  const cacheKey = `graph_data_${deviceId}_${stage}_${sensorKey}`;
  const lastError = useRef(0);

  const [dataKey, setDataKey] = useState(cacheKey);
  const [chartData, setChartData] = useState<ChartPoint[]>(() => offlineService.get<ChartPoint[]>(cacheKey) ?? []);
  const [loading, setLoading] = useState(() => Boolean(deviceId) && !offlineService.get<ChartPoint[]>(cacheKey)?.length);
  if (dataKey !== cacheKey) {
    const cached = offlineService.get<ChartPoint[]>(cacheKey) ?? [];
    setDataKey(cacheKey);
    setChartData(cached);
    setLoading(Boolean(deviceId) && cached.length === 0);
  }

  const fetchData = useCallback(async () => {
    if (!deviceId) return;
    const cached = () => offlineService.get<ChartPoint[]>(cacheKey) ?? [];
    if (!online || deviceOffline) {
      setChartData(cached());
      setLoading(false);
      return;
    }
    const round = (v: number) => roundFor(sensorType, v);
    try {
      const token = await getToken();
      const { data } = await api.get(`/api/sensors/device/${deviceId}/hourly?drawer=${encodeURIComponent(stage)}`, withToken(token));
      const points: ChartPoint[] = (Array.isArray(data) ? data : [])
        .filter((h: Record<string, unknown>) => typeof h[sensorKey] === "number")
        .map((h: Record<string, number | string>) => ({ time: hourLabel(new Date(h.hour)), value: round(h[sensorKey] as number) }));
      const { data: current } = await api.get(`/api/sensors/device/${deviceId}?drawer=${encodeURIComponent(stage)}`, withToken(token));
      const raw = current?.[sensorKey];
      const next = typeof raw === "number" ? withCurrent(points, round(raw)) : points;
      setChartData(next);
      offlineService.set(cacheKey, next);
    } catch {
      setChartData(cached());
      const now = stamp();
      if (now - lastError.current > 60000) {
        lastError.current = now;
        toast.show(`Failed to load ${sensorType} graph data`);
      }
    } finally {
      setLoading(false);
    }
  }, [deviceId, online, deviceOffline, cacheKey, sensorType, getToken, stage, sensorKey, toast]);

  useEffect(() => {
    if (!deviceId) return;
    const first = setTimeout(() => void fetchData(), 0);
    const tick = setInterval(() => {
      if (online && !deviceOffline) void fetchData();
    }, 60000);
    return () => {
      clearTimeout(first);
      clearInterval(tick);
    };
  }, [deviceId, online, deviceOffline, fetchData]);

  useEffect(() => {
    if (!deviceId) return;
    const onSensor = (data: Record<string, unknown>) => {
      const raw = data?.[sensorKey];
      if (typeof raw !== "number" || typeof data?.drawerName !== "string" || !data.drawerName.trim().startsWith(stage)) return;
      setChartData((prev) => withCurrent(prev, roundFor(sensorType, raw)));
    };
    actuatorService.onSensor(deviceId, onSensor);
    return () => actuatorService.offSensor(deviceId, onSensor);
  }, [deviceId, stage, sensorKey, sensorType]);

  const reading = useMemo(() => {
    const latest = chartData.length > 0 ? chartData[chartData.length - 1].value : 0;
    if (latest >= upperLimit) return { latest, status: "crit" as Status, label: "Too high" };
    if (latest >= warningLimit) return { latest, status: "warn" as Status, label: "Getting high" };
    if (latest <= lowerLimit) return { latest, status: "idle" as Status, label: "Too low" };
    return { latest, status: "ok" as Status, label: "In range" };
  }, [chartData, upperLimit, warningLimit, lowerLimit]);

  const title = DISPLAY_TITLE_MAP[keyOf(sensorType)] ?? sensorType;
  const height = width >= 1200 ? 360 : 260;
  const head = (
    <Text accessibilityRole="header" style={styles.title}>
      {title}
    </Text>
  );

  if (loading || chartData.length === 0) {
    return (
      <View style={[styles.card, { borderTopColor: c.wall }]}>
        {head}
        <View style={[styles.state, { minHeight: height, borderColor: c.borderStrong }]}>
          {loading ? <ActivityIndicator color={c.text} accessibilityLabel="Loading readings" /> : <Text variant="caption" color="text2">No readings yet for this drawer.</Text>}
        </View>
      </View>
    );
  }

  const limits = [
    { label: "Upper limit", value: upperLimit },
    ...(warningLimit !== upperLimit ? [{ label: "Near the edge", value: warningLimit }] : []),
    { label: "Lower limit", value: lowerLimit },
  ];
  const valueColor = reading.status === "crit" ? c.crit : reading.status === "warn" ? c.warn : c.text;

  return (
    <View style={[styles.card, { borderTopColor: c.wall }]}>
      <View style={styles.head}>
        <View style={styles.headText}>
          {head}
          <Text variant="caption" color="text2" style={styles.sub}>
            Latest hour
          </Text>
        </View>
        <View style={styles.now}>
          <View style={styles.valueRow}>
            <Text tabular style={[styles.value, { color: valueColor }]}>
              {formatGraphValue(sensorType, reading.latest)}
            </Text>
            <Text variant="caption" color="text2" style={styles.unit}>
              {unit}
            </Text>
          </View>
          <StatusPill status={reading.status}>{reading.label}</StatusPill>
        </View>
      </View>
      <LineChart
        points={chartData}
        limits={{ lower: lowerLimit, upper: upperLimit, warning: warningLimit }}
        unit={unit}
        label={`${title} chart`}
        height={height}
        format={(v) => formatGraphValue(sensorType, v)}
      />
      <View style={[styles.limits, { borderTopColor: c.wall }]}>
        {limits.map((l) => (
          <View key={l.label} style={styles.limit}>
            <View style={styles.limitLabel}>
              <Svg width={14} height={2}>
                <Line x1={0} x2={14} y1={1} y2={1} stroke={c.text2} strokeWidth={2} strokeDasharray="4 2" />
              </Svg>
              <Text color="text2" style={styles.limitText} numberOfLines={1}>
                {l.label}
              </Text>
            </View>
            <Text tabular style={styles.limitValue}>{`${l.value}${unit}`}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { gap: 16, minWidth: 0, paddingTop: 14, borderTopWidth: 1 },
  head: { flexDirection: "row", alignItems: "flex-end", justifyContent: "space-between", gap: 12 },
  headText: { flexShrink: 1 },
  title: { fontFamily: "ArchivoCond-800", fontSize: 28, lineHeight: 28 },
  sub: { marginTop: 6 },
  now: { alignItems: "flex-end", gap: 6 },
  valueRow: { flexDirection: "row", alignItems: "baseline" },
  value: { fontFamily: "Archivo-800", fontSize: 40, lineHeight: 40, letterSpacing: -1.2 },
  unit: { marginLeft: 3, fontFamily: "Archivo-700" },
  state: { alignItems: "center", justifyContent: "center", borderWidth: 1, borderStyle: "dashed" },
  limits: { flexDirection: "row", borderTopWidth: 1 },
  limit: { flex: 1, minWidth: 0, gap: 2, paddingTop: 10, paddingRight: 10 },
  limitLabel: { flexDirection: "row", alignItems: "center", gap: 6 },
  limitText: { flexShrink: 1, fontSize: 12, lineHeight: 16 },
  limitValue: { fontFamily: "Archivo-800", fontSize: 17, lineHeight: 21 },
});
