import { useCallback, useEffect, useEffectEvent, useRef, useState } from "react";
import { Pressable, StyleSheet, View, useWindowDimensions, type PressableStateCallbackType, type TextStyle } from "react-native";
import { useFocusEffect } from "expo-router";
import { useTheme } from "@/theme";
import { Card, Icon, KeyValue, Page, Text, focusRing, useToast, type WebPressState } from "@/components/ui";
import { Hatch } from "@/components/Hatch";
import { useKeyboardFocusMode } from "@/platform/focusVisible";
import { timers } from "../../assets/assets";
import { useDevice } from "@/context/DeviceContext";
import { actuatorService } from "@/services/socket/socket";

const MAX_SECONDS = 10 * 3600;

const normalizeLightState = (state: unknown) => {
  if (typeof state === "object" && state !== null && "time" in state) {
    const s = state as { time?: number; startTime?: number };
    return { time: s.time || 0, startTime: s.startTime || Date.now() };
  }
  if (typeof state === "number") return { time: Math.max(0, Math.min(MAX_SECONDS, Math.round(state))), startTime: Date.now() };
  if (typeof state === "boolean") return { time: state ? 36000 : 0, startTime: Date.now() };
  return null;
};

const formatDuration = (seconds: number) => {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.round((seconds % 3600) / 60);
  return hours > 0 ? `${hours} h` : `${minutes} min`;
};

const stamp = () => Date.now();

const formatClock = (ms: number) => new Date(ms).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

export const formatLeft = (ms: number) => {
  if (ms <= 0) return "0:00";
  const totalMinutes = Math.floor(ms / 60000);
  return `${Math.floor(totalMinutes / 60)}:${String(totalMinutes % 60).padStart(2, "0")}`;
};

function Countdown({ end, style, onComplete }: { end: number; style: TextStyle; onComplete(): void }) {
  const [now, setNow] = useState(stamp);
  const done = useRef(false);
  const fire = useEffectEvent(onComplete);
  useEffect(() => {
    done.current = false;
    const tick = setInterval(() => setNow(stamp()), 1000);
    return () => clearInterval(tick);
  }, [end]);
  useEffect(() => {
    if (now >= end && !done.current) {
      done.current = true;
      fire();
    }
  }, [now, end]);
  return <Text style={style}>{formatLeft(end - now)}</Text>;
}

function Ruler({ on, nowPct, endPct }: { on: boolean; nowPct: number; endPct: number }) {
  const { c } = useTheme();
  return (
    <View style={styles.ruler} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <View style={[styles.track, { borderColor: c.wall }]}>
        {Array.from({ length: 9 }, (_, i) => (
          <View key={i} style={[styles.gridLine, { left: `${(i + 1) * 10}%`, backgroundColor: c.border }]} />
        ))}
        {on && (
          <View style={[styles.segment, { left: 0, width: `${nowPct}%` }]}>
            <Hatch color={c.text3} gap={6} stroke={1} />
          </View>
        )}
        {on && <View style={[styles.segment, { left: `${nowPct}%`, width: `${Math.max(0, endPct - nowPct)}%`, backgroundColor: c.wall }]} />}
        {on && <View style={[styles.now, { left: `${nowPct}%`, backgroundColor: c.accent }]} />}
      </View>
      <View style={styles.ticks}>
        {Array.from({ length: 11 }, (_, h) => {
          const edge = h === 0 ? "start" : h === 10 ? "end" : "mid";
          return (
            <View key={h} style={[styles.tick, { left: `${h * 10}%` }, edge === "start" ? styles.tickStart : edge === "end" ? styles.tickEnd : styles.tickMid]}>
              <View style={[styles.tickMark, { backgroundColor: c.text2 }, edge === "start" ? { left: 0 } : edge === "end" ? { right: 0 } : { left: 19.5 }]} />
              <Text tabular color="text2" style={[styles.tickLabel, { textAlign: edge === "start" ? "left" : edge === "end" ? "right" : "center" }]}>
                {h % 2 === 0 ? `${h} h` : ""}
              </Text>
            </View>
          );
        })}
      </View>
    </View>
  );
}

function Preset({ label, icon, active, first, onPress }: { label: string; icon: "sunny-outline" | "power-outline"; active: boolean; first: boolean; onPress(): void }) {
  const { c } = useTheme();
  const keyboard = useKeyboardFocusMode();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected: active, disabled: active }}
      disabled={active}
      onPress={onPress}
      style={(s: PressableStateCallbackType) => {
        const { hovered, focused } = s as WebPressState;
        return [
          styles.preset,
          !first && { borderLeftWidth: 1, borderLeftColor: c.wall },
          { backgroundColor: active ? c.wall : hovered ? c.surface2 : "transparent" },
          focused && keyboard && focusRing(c),
        ];
      }}
    >
      <Icon name={icon} size={22} tint={active ? c.bg : c.text} />
      <Text style={[styles.presetLabel, { color: active ? c.bg : c.text }]}>{label}</Text>
    </Pressable>
  );
}

export default function Light() {
  const { c } = useTheme();
  const toast = useToast();
  const { width } = useWindowDimensions();
  const { currentDevice, refreshDevices } = useDevice();
  const [time, setTime] = useState<number>(timers[0].seconds);
  const [startTime, setStartTime] = useState<number>(stamp);
  const deviceId = currentDevice?._id;
  const lightId = deviceId ? `${deviceId}:light` : "light";
  const end = startTime + time * 1000;
  const on = time > 0;
  const offline = currentDevice?.status === "offline";

  const fetchState = useCallback(async () => {
    if (!deviceId) return;
    try {
      const next = normalizeLightState(await actuatorService.getState(lightId));
      if (next) {
        setTime(next.time);
        setStartTime(next.startTime);
      }
    } catch {
      return;
    }
  }, [deviceId, lightId]);

  useEffect(() => {
    if (!deviceId) return;
    const first = setTimeout(() => void fetchState(), 0);
    const onLight = (state: unknown) => {
      const next = normalizeLightState(state);
      if (next) {
        setTime(next.time);
        setStartTime(next.startTime);
      }
    };
    actuatorService.on(lightId, onLight);
    return () => {
      clearTimeout(first);
      actuatorService.off(lightId, onLight);
    };
  }, [deviceId, lightId, fetchState]);

  useFocusEffect(
    useCallback(() => {
      void fetchState();
    }, [fetchState]),
  );

  const complete = async () => {
    if (!deviceId) return;
    try {
      const offTime = stamp();
      await actuatorService.emit(lightId, { time: 0, startTime: offTime });
      setTime(0);
      setStartTime(offTime);
      toast.show("Light timer completed - Light Off");
    } catch {
      toast.show("Failed to finalize light timer", "crit");
      await fetchState();
    }
  };

  const change = async (next: number) => {
    if (!deviceId) {
      toast.show("No device selected. Go to Devices to add a device.");
      return;
    }
    if (offline) {
      toast.show("Device is offline", "crit");
      return;
    }
    if (next > 0 === on) return;
    const nextStart = stamp();
    try {
      await actuatorService.emit(lightId, { time: next, startTime: nextStart });
      setTime(next);
      setStartTime(nextStart);
      toast.show(`Light set to ${timers.find((t) => t.seconds === next)?.name || "Off"}`);
    } catch {
      toast.show("Failed to update light state", "crit");
      await fetchState();
    }
  };

  const [now, setNow] = useState(stamp);
  useEffect(() => {
    if (!on) return;
    const first = setTimeout(() => setNow(stamp()), 0);
    const tick = setInterval(() => setNow(stamp()), 30000);
    return () => {
      clearTimeout(first);
      clearInterval(tick);
    };
  }, [on, startTime]);

  const elapsed = on ? Math.min(time, Math.max(0, (now - startTime) / 1000)) : 0;
  const nowPct = (elapsed / MAX_SECONDS) * 100;
  const endPct = on ? (time / MAX_SECONDS) * 100 : 0;
  const wide = width >= 900;
  const big = wide ? 160 : Math.min(132, Math.max(76, 0.28 * width));
  const timeStyle: TextStyle = { fontFamily: "ArchivoXCond-800", fontSize: big, lineHeight: big * 0.88, letterSpacing: -0.04 * big, color: on ? c.text : c.text3, fontVariant: ["tabular-nums"] };

  return (
    <Page
      title="Light"
      subtitle="The rack light, for adult flies to mate. It turns itself off when the time is up."
      onRefresh={async () => {
        await refreshDevices();
        await fetchState();
      }}
    >
      <View style={[styles.layout, wide && styles.layoutWide]}>
        <View accessibilityLabel="Light timer" style={[styles.state, wide && styles.stateWide]}>
          <Text style={[styles.word, { color: on ? c.text : c.text2 }]}>{on ? "On" : "Off"}</Text>
          <View accessibilityLiveRegion="polite">
            {on ? <Countdown key={startTime} end={end} style={timeStyle} onComplete={() => void complete()} /> : <Text style={timeStyle}>0:00</Text>}
          </View>
          <Text variant="caption" color="text2" style={styles.timeLabel}>
            {on ? `Hours and minutes left · off at ${formatClock(end)}` : "Nothing is scheduled."}
          </Text>
          <Ruler on={on} nowPct={nowPct} endPct={endPct} />
          <View role="group" accessibilityLabel="Light timer" style={[styles.actions, { borderColor: c.wall }]}>
            {timers.map((t, i) => (
              <Preset
                key={t.id}
                first={i === 0}
                label={t.seconds > 0 ? `On for ${formatDuration(t.seconds)}` : "Off now"}
                icon={t.seconds > 0 ? "sunny-outline" : "power-outline"}
                active={t.seconds > 0 === on}
                onPress={() => void change(t.seconds)}
              />
            ))}
          </View>
          {offline && <Text style={[styles.note, { backgroundColor: c.warnSoft, color: c.warn }]}>{"The device is offline. Changes won't reach the light until it's back."}</Text>}
          {!deviceId && <Text style={[styles.note, { backgroundColor: c.warnSoft, color: c.warn }]}>No device selected. Add one in Devices.</Text>}
        </View>

        <View style={[styles.side, wide && styles.sideWide]}>
          <Card title="Schedule">
            <KeyValue
              rows={[
                ["State", on ? "On" : "Off"],
                ["Started", on ? formatClock(startTime) : "—"],
                ["Turns off", on ? formatClock(end) : "—"],
                ["Device", currentDevice?.name ?? "—"],
              ]}
            />
          </Card>
          <Card title="Why a timer">
            <Text color="text2" style={styles.about}>
              {"Adult flies need light to mate. The timer runs up to 10 hours and switches the light off on its own, so you don't have to come back for it."}
            </Text>
          </Card>
        </View>
      </View>
    </Page>
  );
}

const styles = StyleSheet.create({
  layout: { gap: 32, minWidth: 0 },
  layoutWide: { flexDirection: "row", alignItems: "flex-start", gap: 48 },
  state: { gap: 6, minWidth: 0 },
  stateWide: { flex: 1.6 },
  word: { fontFamily: "ArchivoCond-800", fontSize: 17, lineHeight: 20, letterSpacing: 0.68, textTransform: "uppercase" },
  timeLabel: { marginTop: 4 },
  ruler: { marginTop: 22, marginBottom: 6 },
  track: { height: 28, borderWidth: 1 },
  gridLine: { position: "absolute", top: 0, bottom: 0, width: 1, marginLeft: -1 },
  segment: { position: "absolute", top: 0, bottom: 0, overflow: "hidden" },
  now: { position: "absolute", top: -6, bottom: -6, width: 2 },
  ticks: { height: 20 },
  tick: { position: "absolute", top: 0, width: 40, paddingTop: 6 },
  tickStart: { marginLeft: 0 },
  tickMid: { marginLeft: -20 },
  tickEnd: { marginLeft: -40 },
  tickMark: { position: "absolute", top: 0, width: 1, height: 4 },
  tickLabel: { fontFamily: "Archivo-700", fontSize: 11, lineHeight: 13 },
  actions: { flexDirection: "row", marginTop: 14, borderWidth: 1 },
  preset: { flex: 1, flexDirection: "row", alignItems: "center", gap: 10, minHeight: 56, paddingHorizontal: 14 },
  presetLabel: { flexShrink: 1, fontFamily: "Archivo-800", fontSize: 15, lineHeight: 19 },
  note: { marginTop: 8, paddingVertical: 8, paddingHorizontal: 10, fontFamily: "Archivo-700", fontSize: 13, lineHeight: 17 },
  side: { gap: 28, minWidth: 0 },
  sideWide: { flex: 1, minWidth: 260 },
  about: { maxWidth: 520 },
});
