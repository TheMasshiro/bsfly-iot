import type { Href } from "expo-router";
import type { IconName } from "@/components/ui";

export type NavItem = { label: string; url: Href & string; icon: IconName };

export const primaryNav: NavItem[] = [
  { label: "Rack", url: "/dashboard", icon: "layers-outline" },
  { label: "Light", url: "/light", icon: "sunny-outline" },
  { label: "Trends", url: "/analytics", icon: "analytics-outline" },
];

export const secondaryNav: NavItem[] = [
  { label: "Devices", url: "/devices", icon: "hardware-chip-outline" },
  { label: "Export data", url: "/data/backup", icon: "download-outline" },
  { label: "About", url: "/about", icon: "information-circle-outline" },
];
