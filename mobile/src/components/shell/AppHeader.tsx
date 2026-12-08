import { Pressable, StyleSheet, View, useWindowDimensions, type PressableStateCallbackType } from "react-native";
import { useRouter } from "expo-router";
import { useTheme } from "@/theme";
import { Icon, Text, focusRing, type WebPressState } from "@/components/ui";
import { useKeyboardFocusMode } from "@/platform/focusVisible";
import { useDevice } from "@/context/DeviceContext";
import { useNotification } from "@/context/NotificationContext";
import { useOnlineStatus } from "@/hooks/useOnlineStatus";
import { formatRelativeTime } from "@/utils/time";
import { useShell } from "./ShellContext";

export function AppHeader() {
  const { c } = useTheme();
  const { width } = useWindowDimensions();
  const keyboard = useKeyboardFocusMode();
  const router = useRouter();
  const shell = useShell();
  const { currentDevice, devices, failed } = useDevice();
  const { unreadCount } = useNotification();
  const online = useOnlineStatus();
  const deviceOnline = currentDevice?.status === "online";
  const kind = !currentDevice ? "none" : deviceOnline ? "online" : "offline";
  const state = !currentDevice
    ? failed
      ? ""
      : "Add a device"
    : deviceOnline
      ? "Online"
      : `Offline${currentDevice.lastSeen ? " · " + formatRelativeTime(currentDevice.lastSeen) : ""}`;
  const name = currentDevice?.name ?? (failed ? "Server unreachable" : "No device");
  const openDevices = () => (devices.length > 1 ? shell.openDeviceMenu() : router.navigate("/devices"));
  const unread = unreadCount > 0;

  return (
    <View>
      <View style={[styles.bar, { minHeight: width < 768 ? 52 : 56, borderBottomColor: c.border, backgroundColor: c.bg }]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={
            currentDevice
              ? `Device ${currentDevice.name}, ${state}. ${devices.length > 1 ? "Change device" : "Open devices"}`
              : failed
                ? "Server unreachable. Open devices"
                : "No device. Add a device"
          }
          onPress={openDevices}
          style={(s: PressableStateCallbackType) => [styles.device, { maxWidth: Math.min(width * 0.72, 420) }, (s as WebPressState).focused && keyboard && focusRing(c)]}
        >
          <View
            style={[
              styles.dot,
              { borderColor: kind === "online" ? c.text : kind === "offline" ? c.crit : c.text3, backgroundColor: kind === "online" ? c.text : "transparent" },
            ]}
          />
          <Text numberOfLines={1} style={[styles.name, { color: c.text }]}>
            {name}
          </Text>
          {!!state && (
            <Text numberOfLines={1} variant="caption" style={[styles.state, kind === "offline" ? { color: c.crit, fontFamily: "Archivo-700" } : { color: c.text2 }]}>
              {state}
            </Text>
          )}
          {devices.length > 1 && <Icon name="chevron-down-outline" size={18} color="text2" />}
        </Pressable>
        <View style={styles.spacer} />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Alerts, ${unreadCount} unread`}
          onPress={shell.openNotifications}
          style={(s: PressableStateCallbackType) => [
            styles.alerts,
            { borderColor: unread ? c.crit : c.borderStrong, backgroundColor: unread ? c.crit : "transparent" },
            (s as WebPressState).focused && keyboard && focusRing(c),
          ]}
        >
          <Icon name="notifications-outline" size={20} color={unread ? "critInk" : "text"} />
          {unread && (
            <Text tabular style={[styles.count, { color: c.critInk }]}>
              {unreadCount > 9 ? "9+" : unreadCount}
            </Text>
          )}
        </Pressable>
      </View>
      {!online && (
        <View accessibilityRole="alert" style={[styles.offline, { backgroundColor: c.warnSoft, borderBottomColor: c.warnLine }]}>
          <Icon name="cloud-offline-outline" size={16} color="warn" />
          <Text style={[styles.offlineText, { color: c.warn }]}>No internet. Showing the last saved readings.</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 12, borderBottomWidth: 1 },
  device: { flexDirection: "row", alignItems: "center", gap: 10, minHeight: 44, paddingLeft: 4, paddingRight: 10, flexShrink: 1 },
  dot: { width: 10, height: 10, borderRadius: 5, borderWidth: 2 },
  name: { fontFamily: "ArchivoCond-800", fontSize: 20, lineHeight: 24, flexShrink: 1 },
  state: { flexShrink: 1 },
  spacer: { flex: 1 },
  alerts: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, height: 40, minWidth: 44, paddingHorizontal: 10, borderWidth: 1 },
  count: { fontFamily: "Archivo-800", fontSize: 13, lineHeight: 16 },
  offline: { flexDirection: "row", alignItems: "center", gap: 8, paddingVertical: 9, paddingHorizontal: 16, borderBottomWidth: 1 },
  offlineText: { flex: 1, fontFamily: "Archivo-700", fontSize: 13, lineHeight: 17 },
});
