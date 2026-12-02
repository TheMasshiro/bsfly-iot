import { analyticsOutline, downloadOutline, hardwareChipOutline, informationCircleOutline, layersOutline, sunnyOutline } from "ionicons/icons";

export interface NavItem {
  label: string;
  url: string;
  icon: string;
}

export const primaryNav: NavItem[] = [
  { label: "Rack", url: "/dashboard", icon: layersOutline },
  { label: "Light", url: "/light", icon: sunnyOutline },
  { label: "Trends", url: "/analytics", icon: analyticsOutline },
];

export const secondaryNav: NavItem[] = [
  { label: "Devices", url: "/devices", icon: hardwareChipOutline },
  { label: "Export data", url: "/data/backup", icon: downloadOutline },
  { label: "About", url: "/about", icon: informationCircleOutline },
];
