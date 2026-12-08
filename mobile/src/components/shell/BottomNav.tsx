import { Pressable, StyleSheet, View, type PressableStateCallbackType } from "react-native";
import { usePathname, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTheme } from "@/theme";
import { Icon, Text, focusRing, type IconName, type WebPressState } from "@/components/ui";
import { useKeyboardFocusMode } from "@/platform/focusVisible";
import { primaryNav, secondaryNav } from "./nav";
import { useShell } from "./ShellContext";

export function BottomNav() {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const pathname = usePathname();
  const shell = useShell();
  const moreActive = secondaryNav.some((i) => i.url === pathname);
  const items: { id: string; label: string; icon: IconName; active: boolean; onPress(): void }[] = [
    ...primaryNav.map((i) => ({ id: i.url, label: i.label, icon: i.icon, active: pathname === i.url, onPress: () => pathname !== i.url && router.navigate(i.url) })),
    { id: "menu", label: "Menu", icon: "menu-outline", active: moreActive, onPress: shell.openMenu },
  ];

  return (
    <View testID="bottom-nav" accessibilityRole="tablist" accessibilityLabel="Main" style={[styles.dock, { backgroundColor: c.bg, borderTopColor: c.wall, paddingBottom: insets.bottom }]}>
      {items.map(({ id, ...item }, i) => (
        <DockItem key={id} first={i === 0} {...item} />
      ))}
    </View>
  );
}

function DockItem({ label, icon, active, first, onPress }: { label: string; icon: IconName; active: boolean; first: boolean; onPress(): void }) {
  const { c } = useTheme();
  const keyboard = useKeyboardFocusMode();
  return (
    <Pressable
      accessibilityRole="tab"
      accessibilityLabel={label}
      accessibilityState={{ selected: active }}
      onPress={onPress}
      style={(s: PressableStateCallbackType) => [
        styles.item,
        !first && { borderLeftWidth: 1, borderLeftColor: c.border },
        active && { backgroundColor: c.accentSoft },
        (s as WebPressState).focused && keyboard && focusRing(c),
      ]}
    >
      {active && <View style={[styles.bar, { backgroundColor: c.accent }]} />}
      <Icon name={icon} size={22} color={active ? "accent" : "text2"} />
      <Text numberOfLines={1} style={[styles.label, { color: active ? c.accent : c.text2 }]}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  dock: { flexDirection: "row", borderTopWidth: 1 },
  item: { flex: 1, minHeight: 58, alignItems: "center", justifyContent: "center", gap: 3, paddingTop: 6, paddingBottom: 5 },
  bar: { position: "absolute", top: 0, left: 0, right: 0, height: 3 },
  label: { fontFamily: "Archivo-700", fontSize: 12, lineHeight: 15 },
});
