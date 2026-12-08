import { useEffect, useId, useState, type ReactNode } from "react";
import { Pressable, StyleSheet, View, useWindowDimensions, type PressableStateCallbackType } from "react-native";
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withTiming } from "react-native-reanimated";
import Svg, { Defs, Line, Pattern, Rect } from "react-native-svg";
import { useTheme } from "@/theme";
import { Icon, Text, focusRing, type WebPressState } from "@/components/ui";
import { useKeyboardFocusMode } from "@/platform/focusVisible";
import { formatRelativeTime } from "@/utils/time";
import { readingsFor, scoreFor, type Reading } from "./insights";
import { DRAWERS, controlsFor, type ControlName, type Drawer, type Snapshot } from "./useFarmData";

const CONTROL_LABEL: Record<ControlName, string> = {
  Fan: "Fan",
  Heater: "Heater",
  Humidifier: "Humidifier",
  "Water Pump": "Water pump",
};

const fmt = (r: Reading) => (r.value === null ? "—" : r.value.toFixed(r.digits));

const rangeText = (r: Reading) => {
  if (!r.range) return "";
  if (r.value !== null && r.status === "crit") return r.value > r.range[1] ? `Above ${r.range[1]}` : `Below ${r.range[0]}`;
  return r.range[0] === 0 ? `Max ${r.range[1]}` : `${r.range[0]}–${r.range[1]}`;
};

const ease = Easing.bezier(0.16, 1, 0.3, 1);

export interface RackSectionProps {
  readings: Record<Drawer, Snapshot>;
  controls: Record<Drawer, Partial<Record<ControlName, boolean>>>;
  canControl: boolean;
  lockReason: string | null;
  busy: ControlName | null;
  stale: boolean;
  light: { on: boolean; label: string; onOpen: () => void };
  onToggle: (drawer: Drawer, control: ControlName) => void;
}

type Size = ReturnType<typeof rackSize>;

function rackSize(width: number) {
  const wide = width >= 768;
  const tiny = width <= 360;
  return {
    narrow: width <= 380,
    value: wide ? 40 : tiny ? 27 : 32,
    soilValue: wide ? 28 : tiny ? 21 : 24,
    headX: wide ? 20 : tiny ? 8 : 12,
    headBottom: wide ? 22 : tiny ? 14 : 16,
    subTop: wide ? 12 : 10,
    subX: wide ? 20 : 12,
    subBottom: wide ? 18 : 14,
    airTop: wide ? 34 : 26,
    lead: wide ? 30 : 22,
  };
}

function Probe({ r, soil, stale, size }: { r: Reading; soil?: boolean; stale: boolean; size: Size }) {
  const { c } = useTheme();
  const crit = r.status === "crit";
  const warn = r.status === "warn";
  const valueColor = crit ? c.crit : warn ? c.warn : r.status === "idle" || stale ? c.text3 : c.text;
  const label = soil ? r.label.replace("Substrate ", "") : r.label;
  const range = soil ? "" : rangeText(r);
  const a11y = `${r.label} ${r.value === null ? "no reading" : `${fmt(r)} ${r.unit}`}${range ? `, ${range}` : ""}`;

  const value = (
    <View style={styles.valueRow}>
      <Text tabular style={{ fontFamily: "Archivo-800", fontSize: soil ? size.soilValue : size.value, lineHeight: soil ? size.soilValue : size.value, letterSpacing: -0.03 * (soil ? size.soilValue : size.value), color: valueColor }}>
        {fmt(r)}
      </Text>
      <Text style={[styles.unit, { color: crit ? c.crit : c.text2 }]}>{r.unit}</Text>
    </View>
  );
  const tagLabel = (
    <Text numberOfLines={1} style={[styles.tagLabel, { color: crit ? c.crit : c.text2 }]}>
      {label}
    </Text>
  );

  if (soil) {
    return (
      <View accessible accessibilityLabel={a11y} style={styles.soilProbe}>
        <View style={[styles.soilLead, { backgroundColor: crit ? c.crit : c.wall }]} />
        <View style={[styles.soilTag, { backgroundColor: c.bg, borderColor: crit ? c.crit : c.wall, borderWidth: crit ? 2 : 1 }]}>
          {tagLabel}
          {value}
        </View>
      </View>
    );
  }

  const lead = crit ? c.crit : warn ? c.warnLine : c.text2;
  const cap = crit ? c.crit : warn ? c.warnLine : c.wall;
  return (
    <View accessible accessibilityLabel={a11y} style={[styles.airProbe, { paddingTop: size.airTop }]}>
      <View style={[styles.airLead, { height: size.lead, backgroundColor: lead }]} />
      <View style={[styles.airCap, { backgroundColor: cap }]} />
      {tagLabel}
      {value}
      {crit ? (
        <Text tabular style={[styles.rangeBadge, { backgroundColor: c.crit, color: c.critInk }]}>
          {range}
        </Text>
      ) : (
        <Text tabular variant="caption" color="text2" style={styles.range}>
          {range}
        </Text>
      )}
    </View>
  );
}

function Hatch({ color, bg }: { color: string; bg: string }) {
  const id = "hatch" + useId().replace(/[^a-zA-Z0-9]/g, "");
  return (
    <Svg style={[StyleSheet.absoluteFill, { pointerEvents: "none" }]}>
      <Defs>
        <Pattern id={id} patternUnits="userSpaceOnUse" width={8} height={8} patternTransform="rotate(45)">
          <Rect x={0} y={0} width={8} height={8} fill={bg} />
          <Rect x={0} y={0} width={1.25} height={8} fill={color} />
        </Pattern>
      </Defs>
      <Rect x={0} y={0} width="100%" height="100%" fill={`url(#${id})`} />
    </Svg>
  );
}

function Wall({ index, color }: { index: number; color: string }) {
  const reduce = useReducedMotion();
  const [width, setWidth] = useState(0);
  const progress = useSharedValue(reduce ? 1 : 0);
  useEffect(() => {
    if (width && !reduce) progress.value = withDelay(index * 140, withTiming(1, { duration: 900, easing: ease }));
  }, [width, reduce, index, progress]);
  const clip = useAnimatedStyle(() => ({ width: width * progress.value }));
  return (
    <View style={[StyleSheet.absoluteFill, styles.wallLayer]} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
      <Animated.View style={[styles.wallClip, clip]}>
        <View style={[styles.wallBox, { width, borderColor: color }]} />
      </Animated.View>
    </View>
  );
}

function LightRow({ light }: { light: RackSectionProps["light"] }) {
  const { c } = useTheme();
  const keyboard = useKeyboardFocusMode();
  const what = light.on ? "Light on" : "Light off";
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${what}, ${light.label}`}
      onPress={light.onOpen}
      style={(s: PressableStateCallbackType) => [styles.light, (s as WebPressState).focused && keyboard && focusRing(c)]}
    >
      {(s: PressableStateCallbackType) => (
        <>
          <Svg height={4} style={styles.beam}>
            <Line x1="0" y1={light.on ? 2 : 1.5} x2="100%" y2={light.on ? 2 : 1.5} stroke={light.on ? c.text : c.text3} strokeWidth={light.on ? 4 : 3} strokeDasharray={light.on ? undefined : "9 6"} />
          </Svg>
          <Text style={[styles.lightWhat, (s as WebPressState).hovered && styles.underline]}>{what}</Text>
          <Text tabular variant="caption" color="text2" style={styles.lightLeft} numberOfLines={1}>
            {light.label}
          </Text>
          <Icon name="arrow-forward" size={18} color="text2" />
        </>
      )}
    </Pressable>
  );
}

function Relay({ label, on, known, working, locked, disabled, edges, onPress }: { label: string; on: boolean; known: boolean; working: boolean; locked: boolean; disabled: boolean; edges: { right: boolean; bottom: boolean; width: `${number}%` }; onPress(): void }) {
  const { c } = useTheme();
  const keyboard = useKeyboardFocusMode();
  const line = locked ? c.borderStrong : c.wall;
  const fill = on ? (locked ? c.text2 : c.wall) : "transparent";
  const ink = on ? c.bg : locked ? c.text2 : c.text;
  const stateInk = on ? c.bg : known ? c.text2 : c.text3;
  const state = working ? "…" : !known ? "—" : on ? "On" : "Off";
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityLabel={label}
      accessibilityState={{ checked: on, disabled, busy: working }}
      disabled={disabled}
      onPress={onPress}
      style={(s: PressableStateCallbackType) => {
        const { hovered, focused, pressed } = s as WebPressState & { pressed: boolean };
        return [
          styles.relay,
          { width: edges.width, backgroundColor: hovered && !disabled && !on ? c.surface2 : fill, borderColor: line, borderStyle: locked ? "dashed" : "solid" },
          edges.right && { borderRightWidth: 1 },
          edges.bottom && { borderBottomWidth: 1 },
          pressed && !disabled && { transform: [{ translateY: 1 }] },
          focused && keyboard && focusRing(c),
        ];
      }}
    >
      <Text style={[styles.relayName, { color: ink }]}>{label}</Text>
      <Text style={[styles.relayState, { color: stateInk }]}>{state}</Text>
    </Pressable>
  );
}

function Slab({ drawer, index, props, size }: { drawer: Drawer; index: number; props: RackSectionProps; size: Size }) {
  const { c } = useTheme();
  const { readings, controls, canControl, lockReason, busy, stale, onToggle } = props;
  const snap = readings[drawer];
  const rs = readingsFor(drawer, snap);
  const air = rs.filter((r) => !r.key.endsWith("Substrate"));
  const soil = rs.filter((r) => r.key.endsWith("Substrate"));
  const score = scoreFor(drawer, snap);
  const names = controlsFor(drawer);
  const cols = size.narrow ? 2 : names.length;
  const locked = !canControl;
  const line = locked ? c.borderStrong : c.wall;
  const updated = snap.updatedAt ? `${stale ? "Last reading" : "Updated"} ${formatRelativeTime(new Date(snap.updatedAt))}` : "No readings yet";

  return (
    <View accessibilityLabel={drawer} style={styles.slab}>
      <View style={styles.slabHead}>
        <Text accessibilityRole="header" style={styles.slabTitle}>
          {drawer}
        </Text>
        <Text variant="caption" color="text2">
          {updated}
          {score !== null && <Text tabular variant="caption" color="text2">{` · Quality ${score}%`}</Text>}
        </Text>
      </View>

      <View style={styles.slabBody}>
        <View style={[styles.headspace, { paddingHorizontal: size.headX, paddingBottom: size.headBottom }]}>
          {air.map((r) => (
            <Probe key={r.key} r={r} stale={stale} size={size} />
          ))}
        </View>
        <View style={[styles.substrate, { borderTopColor: stale ? c.idle : c.substrate, paddingTop: size.subTop, paddingHorizontal: size.subX, paddingBottom: size.subBottom }, soil.length === 0 && styles.substrateEmpty]}>
          <Hatch color={stale ? c.idle : c.substrate} bg={stale ? c.idleSoft : c.substrateBg} />
          <Text style={[styles.substrateNote, { backgroundColor: c.bg, color: c.text2 }]}>
            {soil.length ? "Substrate moisture · aim 60–75 %" : "Substrate · no moisture probes in this drawer"}
          </Text>
          {soil.length > 0 && (
            <View style={styles.soilRow}>
              {soil.map((r) => (
                <Probe key={r.key} r={r} soil stale={stale} size={size} />
              ))}
            </View>
          )}
        </View>
        <Wall index={index} color={c.wall} />
      </View>

      <View role="group" accessibilityLabel={`${drawer} switches`} style={[styles.relays, { borderColor: line, borderStyle: locked ? "dashed" : "solid" }]}>
        {names.map((name, k) => {
          const lastInRow = (k + 1) % cols === 0 || k === names.length - 1;
          return (
            <Relay
              key={name}
              label={CONTROL_LABEL[name]}
              on={Boolean(controls[drawer][name])}
              known={controls[drawer][name] !== undefined}
              working={busy === name}
              locked={locked}
              disabled={!canControl || busy !== null}
              edges={{ right: !lastInRow, bottom: size.narrow, width: `${100 / cols}%` }}
              onPress={() => onToggle(drawer, name)}
            />
          );
        })}
        {lockReason && (
          <View style={[styles.lock, !size.narrow && { borderTopWidth: 1, borderStyle: "dashed", borderTopColor: c.borderStrong }]}>
            <Icon name="lock-closed-outline" size={14} color="text2" />
            <Text color="text2" style={styles.lockText}>
              {lockReason}
            </Text>
          </View>
        )}
      </View>
    </View>
  );
}

export function RackSection(props: RackSectionProps): ReactNode {
  const { width } = useWindowDimensions();
  const size = rackSize(width);
  return (
    <View accessibilityLabel="Rack cross-section" style={styles.rack}>
      <LightRow light={props.light} />
      {DRAWERS.map((drawer, i) => (
        <Slab key={drawer} drawer={drawer} index={i} props={props} size={size} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  rack: { gap: 26, minWidth: 0 },
  light: { flexDirection: "row", alignItems: "center", gap: 10, minHeight: 44, paddingTop: 12 },
  beam: { position: "absolute", top: 0, left: 0, right: 0 },
  lightWhat: { fontFamily: "ArchivoCond-800", fontSize: 17, lineHeight: 20 },
  underline: { textDecorationLine: "underline" },
  lightLeft: { flex: 1 },
  slab: { minWidth: 0 },
  slabHead: { flexDirection: "row", flexWrap: "wrap", alignItems: "baseline", justifyContent: "space-between", columnGap: 12, rowGap: 2, marginBottom: 8 },
  slabTitle: { fontFamily: "ArchivoXCond-850", fontSize: 26, lineHeight: 26, letterSpacing: -0.26, textTransform: "uppercase" },
  slabBody: { position: "relative" },
  wallLayer: { zIndex: 2, pointerEvents: "none" },
  wallClip: { position: "absolute", top: 0, bottom: 0, left: 0, overflow: "hidden" },
  wallBox: { height: "100%", borderWidth: 3, borderTopWidth: 1 },
  headspace: { flexDirection: "row", columnGap: 4 },
  airProbe: { flex: 1, minWidth: 0, gap: 1 },
  airLead: { position: "absolute", top: 0, left: 6, width: 1 },
  airCap: { position: "absolute", top: 0, left: 2, width: 9, height: 6 },
  tagLabel: { fontFamily: "ArchivoCond-700", fontSize: 11, lineHeight: 13, letterSpacing: 0.55, textTransform: "uppercase" },
  valueRow: { flexDirection: "row", alignItems: "baseline" },
  unit: { marginLeft: 2, fontFamily: "Archivo-700", fontSize: 13, lineHeight: 15 },
  range: { fontSize: 12, lineHeight: 15 },
  rangeBadge: { alignSelf: "flex-start", marginTop: 4, paddingHorizontal: 5, paddingVertical: 1, fontFamily: "Archivo-800", fontSize: 12, lineHeight: 15 },
  substrate: { gap: 8, borderTopWidth: 2, overflow: "hidden" },
  substrateEmpty: { minHeight: 44, justifyContent: "center" },
  substrateNote: { alignSelf: "flex-start", paddingHorizontal: 6, paddingVertical: 2, fontFamily: "ArchivoCond-700", fontSize: 11, lineHeight: 13, letterSpacing: 0.44, textTransform: "uppercase" },
  soilRow: { flexDirection: "row", gap: 10 },
  soilProbe: { flex: 1, minWidth: 0, alignItems: "center" },
  soilLead: { width: 3, height: 14 },
  soilTag: { width: "100%", maxWidth: 96, alignItems: "center", gap: 1, paddingTop: 5, paddingHorizontal: 4, paddingBottom: 6 },
  relays: { flexDirection: "row", flexWrap: "wrap", marginTop: 8, borderWidth: 1 },
  relay: { minHeight: 52, justifyContent: "center", gap: 2, paddingVertical: 6, paddingHorizontal: 10 },
  relayName: { fontFamily: "Archivo-700", fontSize: 13, lineHeight: 15 },
  relayState: { fontFamily: "ArchivoCond-800", fontSize: 11, lineHeight: 13, letterSpacing: 0.66, textTransform: "uppercase" },
  lock: { width: "100%", flexDirection: "row", alignItems: "center", gap: 6, paddingVertical: 7, paddingHorizontal: 10 },
  lockText: { flex: 1, fontSize: 12, lineHeight: 16 },
});
