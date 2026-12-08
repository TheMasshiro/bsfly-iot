import { createContext, useContext, useMemo, useState, type ReactNode } from "react";
import { useWindowDimensions } from "react-native";
import { Sheet } from "@/components/ui";
import { DeviceMenu } from "@/components/DeviceMenu";
import { Notifications } from "@/components/Notifications";
import { SideNav } from "./SideNav";
import { shellMode } from "./layout";

type Panel = "menu" | "devices" | "alerts" | null;
type ShellApi = { openMenu(): void; openDeviceMenu(): void; openNotifications(): void; close(): void };

const ShellContext = createContext<ShellApi | null>(null);

export function ShellProvider({ children }: { children: ReactNode }) {
  const [panel, setPanel] = useState<Panel>(null);
  const { width } = useWindowDimensions();
  const api = useMemo<ShellApi>(
    () => ({
      openMenu: () => setPanel("menu"),
      openDeviceMenu: () => setPanel("devices"),
      openNotifications: () => setPanel("alerts"),
      close: () => setPanel(null),
    }),
    [],
  );
  return (
    <ShellContext.Provider value={api}>
      {children}
      <Sheet open={panel === "menu" && shellMode(width) === "phone"} side="left" label="Menu" onClose={api.close}>
        <SideNav mode="sidebar" onNavigate={api.close} />
      </Sheet>
      <Sheet open={panel === "devices"} side="right" label="Choose a device" onClose={api.close}>
        <DeviceMenu onPicked={api.close} />
      </Sheet>
      <Sheet open={panel === "alerts"} side="right" label="Alerts" onClose={api.close}>
        <Notifications />
      </Sheet>
    </ShellContext.Provider>
  );
}

export function useShell(): ShellApi {
  const api = useContext(ShellContext);
  if (!api) throw new Error("useShell must be used inside ShellProvider");
  return api;
}
