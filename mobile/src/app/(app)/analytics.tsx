import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Pressable, StyleSheet, View, useWindowDimensions, type PressableStateCallbackType } from "react-native";
import { useTheme } from "@/theme";
import { Page, Segmented, Text, focusRing, useToast, type WebPressState } from "@/components/ui";
import { Graph } from "@/components/Graph/Graph";
import { lifecycleThresholds } from "@/config/thresholds";
import { useDevice } from "@/context/DeviceContext";
import { useLifeCycle, type Stage } from "@/context/LifeCycleContext";
import { useOnlineStatus } from "@/hooks/useOnlineStatus";
import { useKeyboardFocusMode } from "@/platform/focusVisible";
import { statusOf, statusText, type Status } from "@/lib/status";
import { offlineService } from "@/services/offline/OfflineService";
import { actuatorService } from "@/services/socket/socket";
import { api, withToken } from "@/utils/api";

interface SensorValues {
  temperature: number | null;
  humidity: number | null;
  moisture: number | null;
  leftSubstrate: number | null;
  centerSubstrate: number | null;
  rightSubstrate: number | null;
  ammonia: number | null;
}

const EMPTY: SensorValues = { temperature: null, humidity: null, moisture: null, leftSubstrate: null, centerSubstrate: null, rightSubstrate: null, ammonia: null };

const SENSOR_LABEL: Record<string, string> = { "Left Substrate": "Left", "Center Substrate": "Middle", "Right Substrate": "Right" };

const formatValue = (sensor: string, value: number | null) => {
  if (value === null) return "—";
  return sensor.endsWith("Substrate") || sensor === "Moisture" ? Math.round(value).toString() : value.toFixed(1);
};

const normalizeDrawer = (name: unknown) => {
  if (typeof name !== "string") return null;
  const t = name.trim();
  if (t.startsWith("Drawer 2")) return "Drawer 2";
  if (t.startsWith("Drawer 1")) return "Drawer 1";
  return t || null;
};

const num = (v: unknown) => (typeof v === "number" ? v : null);

export const normalizeSensorValues = (data: Record<string, unknown> | null | undefined): SensorValues => {
  const leftSubstrate = num(data?.leftSubstrate ?? data?.leftSoil);
  const centerSubstrate = num(data?.centerSubstrate ?? data?.centerSoil);
  const rightSubstrate = num(data?.rightSubstrate ?? data?.rightSoil);
  const soil = [leftSubstrate, centerSubstrate, rightSubstrate].filter((v): v is number => v !== null);
  return {
    temperature: num(data?.temperature),
    humidity: num(data?.humidity),
    moisture: num(data?.moisture) ?? (soil.length ? soil.reduce((a, b) => a + b, 0) / soil.length : null),
    leftSubstrate,
    centerSubstrate,
    rightSubstrate,
    ammonia: num(data?.ammonia),
  };
};

const READING_KEY: Record<string, keyof SensorValues> = {
  Temperature: "temperature",
  Humidity: "humidity",
  "Left Substrate": "leftSubstrate",
  "Center Substrate": "centerSubstrate",
  "Right Substrate": "rightSubstrate",
};

const stamp = () => Date.now();
const cacheKeyFor = (deviceId: string | undefined, stage: Stage) => `sensor_current_${deviceId}_${stage}`;

function SensorRow({ name, value, unit, status, word, active, onPress }: { name: string; value: string; unit: string; status: Status; word: string; active: boolean; onPress(): void }) {
  const { c } = useTheme();
  const keyboard = useKeyboardFocusMode();
  const crit = status === "crit";
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${name} ${value} ${unit}, ${word}`}
      accessibilityState={{ selected: active }}
      onPress={onPress}
      style={(s: PressableStateCallbackType) => {
        const { hovered, focused } = s as WebPressState;
        return [styles.row, { borderBottomColor: c.border }, active ? { backgroundColor: c.accentSoft } : hovered && { backgroundColor: c.surface2 }, focused && keyboard && focusRing(c)];
      }}
    >
      <Text numberOfLines={1} style={[styles.rowName, { color: active ? c.accent : c.text }]}>
        {name}
      </Text>
      <View style={styles.rowValue}>
        <Text tabular style={[styles.rowNumber, { color: crit ? c.crit : c.text }]}>
          {value}
        </Text>
        <Text color="text2" style={styles.rowUnit}>
          {unit}
        </Text>
      </View>
      <Text style={[styles.rowWord, { color: crit ? c.crit : c.text2 }]}>{word}</Text>
      {active && <View style={[styles.rowBar, { backgroundColor: c.accent }]} />}
    </Pressable>
  );
}

export default function Analytics() {
  const { c } = useTheme();
  const toast = useToast();
  const { width } = useWindowDimensions();
  const { stage, setStage } = useLifeCycle();
  const { currentDevice, refreshDevices, getToken } = useDevice();
  const online = useOnlineStatus();
  const deviceId = currentDevice?._id;
  const deviceOffline = currentDevice?.status === "offline";
  const thresholds = lifecycleThresholds[stage];
  const [selected, setSelected] = useState("Temperature");
  const [byDrawer, setByDrawer] = useState<Record<Stage, SensorValues>>(() => ({
    "Drawer 1": offlineService.get<SensorValues>(cacheKeyFor(deviceId, "Drawer 1")) ?? EMPTY,
    "Drawer 2": offlineService.get<SensorValues>(cacheKeyFor(deviceId, "Drawer 2")) ?? EMPTY,
  }));
  const values = byDrawer[stage];
  const lastError = useRef(0);

  const put = useCallback((target: Stage, next: SensorValues) => setByDrawer((prev) => ({ ...prev, [target]: next })), []);

  const fetchCurrent = useCallback(
    async (target: Stage = stage) => {
      if (!deviceId) return;
      const key = cacheKeyFor(deviceId, target);
      if (!online || deviceOffline) {
        const cached = offlineService.get<SensorValues>(key);
        if (cached) put(target, cached);
        return;
      }
      try {
        const token = await getToken();
        const { data } = await api.get(`/api/sensors/device/${deviceId}?drawer=${encodeURIComponent(target)}`, withToken(token));
        const next = normalizeSensorValues(data);
        put(target, next);
        offlineService.set(key, next);
      } catch {
        const cached = offlineService.get<SensorValues>(key);
        if (cached) put(target, cached);
        const now = stamp();
        if (now - lastError.current > 5000) {
          lastError.current = now;
          toast.show("Failed to load sensor data", "crit");
        }
      }
    },
    [deviceId, online, deviceOffline, stage, getToken, put, toast],
  );

  useEffect(() => {
    if (!deviceId) return;
    const first = setTimeout(() => void fetchCurrent(stage), 0);
    const tick = setInterval(() => void fetchCurrent(stage), 60000);
    return () => {
      clearTimeout(first);
      clearInterval(tick);
    };
  }, [deviceId, stage, fetchCurrent]);

  useEffect(() => {
    if (!deviceId) return;
    const onSensor = (data: Record<string, unknown>) => {
      if (normalizeDrawer(data?.drawerName) !== stage) return;
      const next = normalizeSensorValues(data);
      put(stage, next);
      offlineService.set(cacheKeyFor(deviceId, stage), next);
    };
    const unsubscribe = offlineService.subscribe((isOnline) => {
      if (isOnline && !deviceOffline) void fetchCurrent(stage);
    });
    actuatorService.onSensor(deviceId, onSensor);
    return () => {
      actuatorService.offSensor(deviceId, onSensor);
      unsubscribe();
    };
  }, [deviceId, deviceOffline, stage, fetchCurrent, put]);

  const sensors = useMemo(() => {
    const moisture = "moisture" in thresholds ? thresholds.moisture : null;
    const list = [
      { id: "1", sensor: "Temperature", max: thresholds.temperature.max, min: thresholds.temperature.min, warn: thresholds.temperature.optimal[1], unit: "°C", threshold: thresholds.temperature },
      { id: "2", sensor: "Humidity", max: thresholds.humidity.max, min: thresholds.humidity.min, warn: thresholds.humidity.optimal[1], unit: "%", threshold: thresholds.humidity },
      ...(moisture && stage === "Drawer 1"
        ? ["Left Substrate", "Center Substrate", "Right Substrate"].map((sensor, i) => ({ id: String(3 + i), sensor, max: moisture.max, min: moisture.min, warn: moisture.optimal[1], unit: "%", threshold: moisture }))
        : []),
    ];
    return list.map((s) => {
      const reading = values[READING_KEY[s.sensor]];
      return { ...s, reading, status: statusOf(reading, s.threshold), word: statusText(reading, s.threshold) };
    });
  }, [thresholds, stage, values]);

  const active = sensors.find((s) => s.sensor === selected) ?? sensors[0];
  const two = width >= 1024;
  const groups = [
    { group: "Air", items: sensors.filter((s) => !s.sensor.endsWith("Substrate")) },
    { group: "Substrate moisture", items: sensors.filter((s) => s.sensor.endsWith("Substrate")) },
  ].filter((g) => g.items.length > 0);

  return (
    <Page title="Trends" subtitle={`${stage} · hourly readings`} onRefresh={() => Promise.all([fetchCurrent(), refreshDevices()])}>
      <View style={styles.drawerSwitch}>
        <Segmented<Stage>
          block
          label="Drawer"
          value={stage}
          onChange={setStage}
          options={[
            { value: "Drawer 1", label: "Drawer 1" },
            { value: "Drawer 2", label: "Drawer 2" },
          ]}
        />
      </View>
      <View style={[styles.layout, two && styles.layoutTwo]}>
        <View role="group" accessibilityLabel="Readings" style={[styles.list, two && styles.listTwo]}>
          {groups.map((g) => (
            <View key={g.group}>
              <Text style={[styles.groupName, { borderBottomColor: c.wall }]}>{g.group}</Text>
              {g.items.map((s) => (
                <SensorRow
                  key={s.id}
                  name={SENSOR_LABEL[s.sensor] ?? s.sensor}
                  value={formatValue(s.sensor, s.reading)}
                  unit={s.unit}
                  status={s.status}
                  word={s.word}
                  active={s.sensor === active?.sensor}
                  onPress={() => setSelected(s.sensor)}
                />
              ))}
            </View>
          ))}
        </View>
        <View style={two ? styles.chart : undefined}>
          {active && <Graph key={`${stage}-${active.sensor}`} sensorType={active.sensor} upperLimit={active.max} lowerLimit={active.min} warningLimit={active.warn} unit={active.unit} />}
        </View>
      </View>
    </Page>
  );
}

const styles = StyleSheet.create({
  drawerSwitch: { marginBottom: 18 },
  layout: { gap: 24, minWidth: 0 },
  layoutTwo: { flexDirection: "row", alignItems: "flex-start", gap: 36 },
  list: { gap: 18, minWidth: 0 },
  listTwo: { width: 330 },
  groupName: { paddingBottom: 6, borderBottomWidth: 1, fontFamily: "ArchivoCond-800", fontSize: 13, lineHeight: 16 },
  row: { flexDirection: "row", alignItems: "baseline", gap: 10, minHeight: 48, paddingVertical: 10, paddingHorizontal: 8, borderBottomWidth: 1 },
  rowName: { flex: 1, fontFamily: "Archivo-700", fontSize: 15, lineHeight: 19 },
  rowValue: { flexDirection: "row", alignItems: "baseline" },
  rowNumber: { fontFamily: "Archivo-800", fontSize: 24, lineHeight: 26, letterSpacing: -0.48 },
  rowUnit: { marginLeft: 2, fontFamily: "Archivo-700", fontSize: 12, lineHeight: 15 },
  rowWord: { width: 64, textAlign: "right", fontFamily: "Archivo-700", fontSize: 12, lineHeight: 15 },
  rowBar: { position: "absolute", left: 0, right: 0, bottom: -1, height: 3 },
  chart: { flex: 1, minWidth: 0 },
});
