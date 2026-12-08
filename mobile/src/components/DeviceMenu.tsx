import { Pressable, ScrollView, StyleSheet, View, type PressableStateCallbackType } from "react-native";
import { useTheme } from "@/theme";
import { Icon, Text, focusRing, type WebPressState } from "@/components/ui";
import { useKeyboardFocusMode } from "@/platform/focusVisible";
import { useDevice } from "@/context/DeviceContext";

export function DeviceMenu({ onPicked }: { onPicked(): void }) {
  const { c } = useTheme();
  const keyboard = useKeyboardFocusMode();
  const { devices, currentDevice, setCurrentDevice } = useDevice();
  return (
    <ScrollView contentContainerStyle={styles.body} style={{ backgroundColor: c.bg }}>
      <Text accessibilityRole="header" style={[styles.title, { borderBottomColor: c.wall }]}>
        Choose a device
      </Text>
      {devices.map((device) => {
        const active = currentDevice?._id === device._id;
        const online = device.status === "online";
        return (
          <Pressable
            key={device._id}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            onPress={() => {
              setCurrentDevice(device);
              onPicked();
            }}
            style={(s: PressableStateCallbackType) => {
              const { hovered, focused } = s as WebPressState;
              return [
                styles.option,
                { borderBottomColor: c.border },
                hovered && !active && { backgroundColor: c.surface2 },
                active && { backgroundColor: c.accentSoft },
                focused && keyboard && focusRing(c),
              ];
            }}
          >
            <View style={[styles.dot, { borderColor: online ? c.text : c.crit, backgroundColor: online ? c.text : "transparent" }]} />
            <View style={styles.text}>
              <Text style={[styles.name, { color: active ? c.accent : c.text }]}>{device.name}</Text>
              <Text tabular variant="caption" style={{ color: active ? c.accent : c.text, opacity: 0.8, fontSize: 12 }}>
                {online ? "Online" : "Offline"} · {device.macAddress}
              </Text>
            </View>
            {active && <Icon name="checkmark-outline" size={20} color="accent" />}
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  body: { paddingTop: 20, paddingHorizontal: 16, paddingBottom: 24 },
  title: { fontFamily: "ArchivoXCond-850", fontSize: 28, lineHeight: 28, paddingBottom: 12, borderBottomWidth: 3 },
  option: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 64, paddingVertical: 10, paddingHorizontal: 12, borderBottomWidth: 1 },
  dot: { width: 10, height: 10, borderRadius: 5, borderWidth: 2 },
  text: { flex: 1, minWidth: 0 },
  name: { fontFamily: "Archivo-800", fontSize: 17, lineHeight: 21 },
});
