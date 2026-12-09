import { useEffect } from "react";
import { AppState, Platform } from "react-native";
import { useDevice } from "@/context/DeviceContext";
import { actuatorService } from "@/services/socket/socket";

let started = false;

export function LiveSync() {
  const { refreshDevices } = useDevice();

  useEffect(() => {
    if (!started) {
      started = true;
      actuatorService.connect();
    }
    const silence = new Map<string, ReturnType<typeof setTimeout>>();
    const onActivity = ({ deviceId }: { deviceId: string }) => {
      clearTimeout(silence.get(deviceId));
      silence.set(deviceId, setTimeout(() => void refreshDevices(), 20000));
    };
    actuatorService.onDeviceActivity(onActivity);
    const id = setInterval(() => void refreshDevices(), 60000);
    return () => {
      clearInterval(id);
      silence.forEach(clearTimeout);
      actuatorService.offDeviceActivity(onActivity);
    };
  }, [refreshDevices]);

  useEffect(() => {
    const sub = AppState.addEventListener("change", (s) => {
      if (s === "active") actuatorService.resume();
    });
    const onVisible = () => {
      if (typeof document !== "undefined" && document.visibilityState === "visible") actuatorService.resume();
    };
    if (Platform.OS === "web" && typeof document !== "undefined") document.addEventListener("visibilitychange", onVisible);
    return () => {
      sub.remove();
      if (Platform.OS === "web" && typeof document !== "undefined") document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);

  return null;
}
