import { useId } from "react";
import Svg, { Defs, G, Line, Path, Pattern, Rect } from "react-native-svg";
import { useTheme } from "@/theme";

const R = 15;
const W = 12.5;
const P = (a: number, r = R) => [32 + r * Math.cos((a * Math.PI) / 180), 33 + r * Math.sin((a * Math.PI) / 180)];
const [sx, sy] = P(-42);
const [ex, ey] = P(38);
const seams = [-98, -158, -218, -278].map((a) => [...P(a, R - W / 2 - 0.4), ...P(a, R + W / 2 + 0.4)]);

export function BrandMark({ size = 36 }: { size?: number }) {
  const { c } = useTheme();
  const id = "brand" + useId().replace(/[^a-zA-Z0-9]/g, "");
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64" accessibilityRole="image" accessibilityLabel="BSFLY">
      <Defs>
        <Pattern id={id} patternUnits="userSpaceOnUse" width={5} height={5} patternTransform="rotate(45)">
          <Rect x={0} y={0} width={5} height={5} fill={c.substrateBg} />
          <Rect x={0} y={0} width={1.3} height={5} fill={c.substrate} />
        </Pattern>
      </Defs>
      <Rect width="64" height="64" fill={c.brand} />
      <G transform="translate(32 31) scale(0.86) translate(-32 -33)">
        <Path d={`M${sx} ${sy}A${R} ${R} 0 1 0 ${ex} ${ey}`} fill="none" stroke={c.brandInk} strokeWidth={W} strokeLinecap="round" />
        {seams.map(([x1, y1, x2, y2], i) => (
          <Line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke={c.brand} strokeWidth="1.8" />
        ))}
        <Rect x={sx - 0.8} y={sy - 2.8} width="3.4" height="3.4" fill={c.brand} />
      </G>
      <Rect x="0" y="46" width="64" height="18" fill={`url(#${id})`} />
      <Rect x="0" y="45" width="64" height="2" fill={c.wall} />
    </Svg>
  );
}
