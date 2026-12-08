import { useId } from "react";
import { StyleSheet, type StyleProp, type ViewStyle } from "react-native";
import Svg, { Defs, Pattern, Rect } from "react-native-svg";

type Props = { color: string; bg?: string; gap?: number; stroke?: number; style?: StyleProp<ViewStyle> };

export function Hatch({ color, bg, gap = 8, stroke = 1.25, style }: Props) {
  const id = "hatch" + useId().replace(/[^a-zA-Z0-9]/g, "");
  return (
    <Svg width="100%" height="100%" style={[StyleSheet.absoluteFill, { pointerEvents: "none" }, style]}>
      <Defs>
        <Pattern id={id} patternUnits="userSpaceOnUse" width={gap} height={gap} patternTransform="rotate(45)">
          {bg && <Rect x={0} y={0} width={gap} height={gap} fill={bg} />}
          <Rect x={0} y={0} width={stroke} height={gap} fill={color} />
        </Pattern>
      </Defs>
      <Rect x={0} y={0} width="100%" height="100%" fill={`url(#${id})`} />
    </Svg>
  );
}
