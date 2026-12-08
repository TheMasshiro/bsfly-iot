import { Text as RNText, type TextProps } from "react-native";
import { useTheme, type Palette, type TypeStyles } from "@/theme";

export type UITextProps = TextProps & {
  variant?: keyof TypeStyles;
  color?: keyof Palette;
  tabular?: boolean;
};

export function Text({ variant = "body", color = "text", tabular, style, ...rest }: UITextProps) {
  const { c, t } = useTheme();
  const s = t[variant];
  return (
    <RNText
      {...rest}
      style={[
        { fontFamily: s.family, fontSize: s.size, lineHeight: s.lineHeight, letterSpacing: s.letterSpacing, color: c[color] },
        tabular && { fontVariant: ["tabular-nums"] },
        style,
      ]}
    />
  );
}
