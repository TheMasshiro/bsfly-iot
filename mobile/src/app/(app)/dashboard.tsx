import { useMemo, useState } from "react";
import { StyleSheet, View, useWindowDimensions } from "react-native";
import { useRouter } from "expo-router";
import Animated, { FadeInDown, useReducedMotion } from "react-native-reanimated";
import { useTheme } from "@/theme";
import { Button, EmptyState, Icon, Page, Segmented, Text, pagePadding, useToast } from "@/components/ui";
import { useDevice } from "@/context/DeviceContext";
import { useOnlineStatus } from "@/hooks/useOnlineStatus";
import { api, withToken } from "@/utils/api";
import { formatRelativeTime } from "@/utils/time";
import { readingsFor } from "@/features/rack/insights";
import { RackSection } from "@/features/rack/RackSection";
import { DRAWERS, useActuators, useDrawerReadings, type ControlName, type Drawer } from "@/features/rack/useFarmData";
import { useReadingAlerts } from "@/features/rack/useReadingAlerts";

const hm = (seconds: number) => {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  return h > 0 ? `${h} h ${m} min` : `${m} min`;
};

type Mode = "auto" | "manual";

export default function Dashboard() {
  const router = useRouter();
  const toast = useToast();
  const { c } = useTheme();
  const { width } = useWindowDimensions();
  const reduce = useReducedMotion();
  const online = useOnlineStatus();
  const { currentDevice, setCurrentDevice, getToken, refreshDevices, loading: devicesLoading, failed: devicesFailed } = useDevice();
  const deviceId = currentDevice?._id;
  const deviceOnline = currentDevice?.status === "online";
  const mode: Mode = currentDevice?.controlMode ?? "auto";

  const { readings, loading, refresh } = useDrawerReadings(deviceId, getToken);
  const { states, lightSeconds, toggle } = useActuators(deviceId);
  const [busy, setBusy] = useState<ControlName | null>(null);
  const [modeBusy, setModeBusy] = useState(false);
  useReadingAlerts(readings, deviceOnline);

  const problems = useMemo(
    () =>
      DRAWERS.flatMap((drawer) =>
        readingsFor(drawer, readings[drawer])
          .filter((r) => r.status === "crit" || r.status === "warn")
          .map((r) => ({ drawer, r })),
      ),
    [readings],
  );
  const hasReadings = DRAWERS.some((d) => readings[d].updatedAt !== null && (readings[d].temperature !== null || readings[d].humidity !== null));
  const stale = Boolean(currentDevice) && !deviceOnline;
  const lightOn = Boolean(lightSeconds && lightSeconds > 0);

  const lockReason = !currentDevice
    ? null
    : !online
      ? "No internet. Switches are locked."
      : !deviceOnline
        ? "The device is offline. Switches are locked."
        : mode === "auto"
          ? "Automatic is switching these. Choose Manual to take over."
          : null;

  const setMode = async (next: Mode) => {
    if (!currentDevice) return;
    setModeBusy(true);
    try {
      const token = await getToken();
      await api.patch(`/api/devices/${currentDevice._id}/control-mode`, { mode: next }, withToken(token));
      setCurrentDevice({ ...currentDevice, controlMode: next });
      toast.show(next === "auto" ? "Automatic is switching now" : "You're switching now");
    } catch {
      toast.show("Couldn't change who's switching. Try again.", "crit");
    } finally {
      setModeBusy(false);
    }
  };

  const onToggle = async (drawer: Drawer, control: ControlName) => {
    setBusy(control);
    try {
      const next = await toggle(drawer, control);
      toast.show(`${drawer} ${control.toLowerCase()} ${next ? "on" : "off"}`);
    } catch {
      toast.show(`Couldn't switch the ${control.toLowerCase()}. Try again.`, "crit");
    } finally {
      setBusy(null);
    }
  };

  if (!devicesLoading && !currentDevice && devicesFailed) {
    return (
      <Page title="Rack" onRefresh={refreshDevices}>
        <EmptyState icon="cloud-offline-outline" title="Can't reach the server" action={<Button kind="outline" label="Try again" onPress={() => void refreshDevices()} />}>
          Your drawers will show here once the connection is back.
        </EmptyState>
      </Page>
    );
  }

  if (!devicesLoading && !currentDevice) {
    return (
      <Page title="Rack">
        <EmptyState icon="hardware-chip-outline" title="No device yet" action={<Button label="Add a device" onPress={() => router.navigate("/devices")} />}>
          Add your ESP32 controller and both drawers will be drawn here, live.
        </EmptyState>
      </Page>
    );
  }

  const waiting = loading || devicesLoading;
  const status = waiting ? "idle" : stale ? "crit" : !hasReadings ? "idle" : problems.some((p) => p.r.status === "crit") ? "crit" : problems.length ? "warn" : "ok";
  const headline = waiting
    ? "Reading the drawers…"
    : stale
      ? `${currentDevice?.name} is offline${currentDevice?.lastSeen ? ` · last seen ${formatRelativeTime(currentDevice.lastSeen)}` : ""}`
      : !hasReadings
        ? "Waiting for the first readings"
        : problems.length === 0
          ? "All readings in range"
          : problems.length === 1
            ? "1 reading out of range"
            : `${problems.length} readings out of range`;

  const two = width >= 1024;
  const tablet = width >= 768;
  const pad = pagePadding(width);
  const ink = status === "crit" ? c.critInk : status === "warn" ? c.warn : status === "idle" ? c.text2 : c.text;
  const tone =
    status === "crit"
      ? { backgroundColor: c.crit, borderColor: tablet ? "transparent" : c.crit }
      : status === "warn"
        ? { backgroundColor: c.warnSoft, borderColor: tablet ? "transparent" : c.warnLine }
        : { borderColor: c.border };

  const side = (
    <View style={[styles.side, two && styles.sideTwo]}>
      <Animated.View
        key={status}
        entering={reduce ? undefined : FadeInDown.duration(420)}
        role="status"
        accessibilityLiveRegion="polite"
        style={[tablet ? styles.statusBox : [styles.statusBleed, { marginHorizontal: -pad.x, marginTop: -pad.top, paddingHorizontal: pad.x }], tone]}
      >
        <View style={styles.headlineRow}>
          {(status === "ok" || status === "crit" || status === "warn") && <Icon name={status === "ok" ? "checkmark-circle-outline" : "alert-circle"} size={20} tint={ink} />}
          <Text style={[styles.headline, { color: ink }]}>{headline}</Text>
        </View>
        {stale && <Text variant="caption" style={[styles.detail, { color: ink }]}>Check its power and Wi-Fi. The drawing shows the last readings.</Text>}
        {!stale && problems.length > 0 && (
          <View style={styles.problems}>
            {problems.map(({ drawer, r }) => {
              const why = r.range && r.value !== null && r.value > r.range[1] ? `above ${r.range[1]}` : `below ${r.range?.[0]}`;
              return (
                <View key={drawer + r.key} style={[styles.problem, two && styles.problemTwo]}>
                  <Text variant="caption" style={[two ? styles.problemDrawerTwo : styles.problemDrawer, { color: ink }]}>{drawer}</Text>
                  <Text style={[styles.problemWhat, { color: ink }]} numberOfLines={two ? 1 : undefined}>
                    {r.label} <Text tabular style={[styles.problemWhat, { color: ink }]}>{r.value?.toFixed(r.digits)}</Text> {r.unit}
                  </Text>
                  <Text variant="caption" style={{ color: ink }}>{why}</Text>
                </View>
              );
            })}
          </View>
        )}
      </Animated.View>

      <View style={[styles.mode, (width <= 380 || two) && styles.modeStacked]}>
        <Text color="text2" style={styles.modeLabel}>{"Who's switching"}</Text>
        <View style={styles.modeControl}>
          <Segmented<Mode>
            block
            label="Who's switching"
            value={mode}
            disabled={modeBusy || !currentDevice || !online}
            onChange={(v) => void setMode(v)}
            options={[
              { value: "auto", label: "Automatic" },
              { value: "manual", label: "Me (manual)" },
            ]}
          />
        </View>
      </View>
    </View>
  );

  const rack = (
    <View style={two ? styles.main : undefined}>
      <RackSection
        readings={readings}
        controls={states}
        canControl={lockReason === null}
        lockReason={lockReason}
        busy={busy}
        stale={stale}
        light={{ on: lightOn, label: lightOn ? `${hm(lightSeconds as number)} left` : "Set a timer", onOpen: () => router.navigate("/light") }}
        onToggle={(d, ctl) => void onToggle(d, ctl)}
      />
    </View>
  );

  return (
    <Page title="Rack" hideTitle onRefresh={() => Promise.all([refresh(), refreshDevices()])}>
      <View style={[styles.home, two && styles.homeTwo]}>
        {two ? rack : side}
        {two ? side : rack}
      </View>
    </Page>
  );
}

const styles = StyleSheet.create({
  home: { gap: 18, minWidth: 0 },
  homeTwo: { flexDirection: "row", alignItems: "flex-start", gap: 36 },
  main: { flex: 1, minWidth: 0 },
  side: { gap: 14, minWidth: 0 },
  sideTwo: { width: 300 },
  statusBleed: { paddingVertical: 12, borderBottomWidth: 1 },
  statusBox: { paddingVertical: 14, paddingHorizontal: 16, borderWidth: 1 },
  headlineRow: { flexDirection: "row", alignItems: "flex-start", gap: 8 },
  headline: { flex: 1, fontFamily: "ArchivoCond-800", fontSize: 20, lineHeight: 23 },
  detail: { marginTop: 4 },
  problems: { marginTop: 8, gap: 2 },
  problem: { flexDirection: "row", alignItems: "baseline", columnGap: 8 },
  problemTwo: { flexWrap: "wrap", paddingVertical: 4 },
  problemDrawer: { width: 64 },
  problemDrawerTwo: { width: "100%", fontSize: 12 },
  problemWhat: { flex: 1, fontFamily: "Archivo-800", fontSize: 15, lineHeight: 20 },
  mode: { flexDirection: "row", alignItems: "center", gap: 12 },
  modeStacked: { flexDirection: "column", alignItems: "stretch", gap: 6 },
  modeLabel: { fontFamily: "Archivo-700", fontSize: 13, lineHeight: 17 },
  modeControl: { flexGrow: 1, flexShrink: 1, minWidth: 0 },
});
