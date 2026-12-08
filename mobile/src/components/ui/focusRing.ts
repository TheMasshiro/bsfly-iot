import type { Palette } from "@/theme";

export const focusRing = (c: Palette) => ({ boxShadow: `0 0 0 2px ${c.bg}, 0 0 0 4px ${c.accent}` });

export type WebPressState = { pressed: boolean; hovered?: boolean; focused?: boolean };
