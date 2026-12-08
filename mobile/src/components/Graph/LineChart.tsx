import { useState } from "react";
import { Platform, StyleSheet, View, type LayoutChangeEvent } from "react-native";
import Svg, { Circle, G, Line, Path, Rect, Text as SvgText } from "react-native-svg";
import { line } from "d3-shape";
import { useTheme } from "@/theme";
import { Text } from "@/components/ui";
import { buildScales, nearestIndex, type ChartLimits, type ChartPoint } from "./scales";

type Props = {
  points: ChartPoint[];
  limits: ChartLimits;
  unit: string;
  label: string;
  height: number;
  format(value: number): string;
};

const PAD = { padLeft: 38, padRight: 10, padTop: 10, padBottom: 26 };
const TIP_WIDTH = 96;

export function LineChart({ points, limits, unit, label, height, format }: Props) {
  const { c } = useTheme();
  const [width, setWidth] = useState(0);
  const [active, setActive] = useState<number | null>(null);
  const s = width > 0 ? buildScales(points, limits, { width, height, ...PAD }) : null;
  const out = (v: number) => v > limits.upper || v < limits.lower;

  const pick = (px: number) => {
    if (s) setActive(nearestIndex(s, points.length, px));
  };
  const onLayout = (e: LayoutChangeEvent) => setWidth(Math.round(e.nativeEvent.layout.width));

  const path = s
    ? (line<ChartPoint>()
        .x((_, i) => s.x(i))
        .y((p) => s.y(p.value))(points) ?? "")
    : "";
  const left = PAD.padLeft;
  const right = width - PAD.padRight;
  const bottom = height - PAD.padBottom;
  const latest = points[points.length - 1];
  const summary = latest ? `${label}. ${points.length} hourly readings from ${points[0].time} to ${latest.time}. Latest ${format(latest.value)} ${unit}.` : label;
  const tipX = s && active !== null ? Math.min(Math.max(s.x(active) - TIP_WIDTH / 2, 0), width - TIP_WIDTH) : 0;

  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={summary}
      style={{ height }}
      onLayout={onLayout}
      onStartShouldSetResponder={() => true}
      onResponderGrant={(e) => pick(e.nativeEvent.locationX)}
      onResponderMove={(e) => pick(e.nativeEvent.locationX)}
      onResponderRelease={() => setActive(null)}
      onResponderTerminate={() => setActive(null)}
      onPointerMove={Platform.OS === "web" ? (e) => pick(e.nativeEvent.offsetX) : undefined}
      onPointerLeave={Platform.OS === "web" ? () => setActive(null) : undefined}
    >
      {s && (
        <Svg width={width} height={height} style={styles.svg}>
          <Rect x={left} y={s.y(limits.upper)} width={right - left} height={Math.max(0, s.y(limits.lower) - s.y(limits.upper))} fill={c.surface2} />
          {s.yTicks.map((t) => (
            <G key={`y${t}`}>
              <Line x1={left} x2={right} y1={s.y(t)} y2={s.y(t)} stroke={c.border} strokeWidth={1} />
              <SvgText x={left - 6} y={s.y(t) + 4} fontSize={11} fontFamily="Archivo-600" fill={c.text3} textAnchor="end">
                {String(t)}
              </SvgText>
            </G>
          ))}
          {s.xTicks.map((i) => (
            <G key={`x${i}`}>
              <Line x1={s.x(i)} x2={s.x(i)} y1={PAD.padTop} y2={bottom} stroke={c.border} strokeWidth={1} />
              <SvgText
                x={s.x(i)}
                y={bottom + 16}
                fontSize={11}
                fontFamily="Archivo-600"
                fill={c.text3}
                textAnchor={i === 0 ? "start" : i === points.length - 1 ? "end" : "middle"}
              >
                {points[i].time}
              </SvgText>
            </G>
          ))}
          <Line x1={left} x2={right} y1={bottom} y2={bottom} stroke={c.border} strokeWidth={1} />
          {[limits.upper, limits.warning, limits.lower].map((v, i) => (
            <Line key={`l${i}`} x1={left} x2={right} y1={s.y(v)} y2={s.y(v)} stroke={c.text3} strokeWidth={1} strokeDasharray="2 3" />
          ))}
          <Path d={path} stroke={c.text} strokeWidth={2} fill="none" strokeLinejoin="round" />
          {points.map((p, i) =>
            out(p.value) ? <Circle key={`p${i}`} cx={s.x(i)} cy={s.y(p.value)} r={5} fill={c.crit} stroke={c.bg} strokeWidth={2} /> : null,
          )}
          {active !== null && (
            <G>
              <Line x1={s.x(active)} x2={s.x(active)} y1={PAD.padTop} y2={bottom} stroke={c.text2} strokeWidth={1} />
              <Circle cx={s.x(active)} cy={s.y(points[active].value)} r={6} fill={out(points[active].value) ? c.crit : c.text} stroke={c.bg} strokeWidth={2} />
            </G>
          )}
        </Svg>
      )}
      {s && active !== null && (
        <View style={[styles.tip, { left: tipX, backgroundColor: c.surface, borderColor: c.border }]}>
          <Text variant="caption" color="text2">
            {points[active].time}
          </Text>
          <Text tabular style={styles.tipValue}>
            {`${format(points[active].value)} ${unit}`}
          </Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  svg: { pointerEvents: "none" },
  tip: { position: "absolute", top: 0, width: TIP_WIDTH, paddingVertical: 6, paddingHorizontal: 8, borderWidth: 1, pointerEvents: "none" },
  tipValue: { fontFamily: "Archivo-800", fontSize: 15, lineHeight: 19 },
});
