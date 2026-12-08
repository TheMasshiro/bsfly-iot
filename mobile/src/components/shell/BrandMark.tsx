import Svg, { Circle, Line, Path, Rect } from "react-native-svg";
import { useTheme } from "@/theme";

const R = 15;
const W = 12.5;
const P = (a: number, r = R) => [32 + r * Math.cos((a * Math.PI) / 180), 33 + r * Math.sin((a * Math.PI) / 180)];
const [sx, sy] = P(-42);
const [ex, ey] = P(38);
const seams = [-98, -158, -218, -278].map((a) => [...P(a, R - W / 2 + 0.2), ...P(a, R + W / 2 - 0.2)]);

export function BrandMark({ size = 36 }: { size?: number }) {
  const { c } = useTheme();
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64" accessibilityRole="image" accessibilityLabel="BSFLY">
      <Rect width="64" height="64" rx="14" fill={c.brand} />
      <Path d={`M${sx} ${sy}A${R} ${R} 0 1 0 ${ex} ${ey}`} fill="none" stroke={c.brandInk} strokeWidth={W} strokeLinecap="round" />
      {seams.map(([x1, y1, x2, y2], i) => (
        <Line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke={c.brand} strokeWidth="1.6" strokeLinecap="round" />
      ))}
      <Circle cx={sx + 0.9} cy={sy - 1.1} r="1.7" fill={c.brand} />
    </Svg>
  );
}
