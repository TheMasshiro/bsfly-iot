import Ionicons from "@expo/vector-icons/Ionicons";
import type { ComponentProps } from "react";
import { useTheme, type Palette } from "@/theme";

export type IconName = ComponentProps<typeof Ionicons>["name"];

type Props = { name: IconName; size?: number; color?: keyof Palette; tint?: string };

export function Icon({ name, size = 20, color = "text", tint }: Props) {
  const { c } = useTheme();
  return <Ionicons name={name} size={size} color={tint ?? c[color]} accessible={false} importantForAccessibility="no" />;
}
