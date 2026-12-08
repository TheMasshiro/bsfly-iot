import { Pressable, ScrollView, StyleSheet, View, type PressableStateCallbackType } from "react-native";
import { Image } from "react-native";
import { usePathname, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTheme, type ThemePref } from "@/theme";
import { Icon, Segmented, Text, focusRing, type IconName, type WebPressState } from "@/components/ui";
import { useKeyboardFocusMode } from "@/platform/focusVisible";
import { useClerk, useUser } from "@/auth";
import { BrandMark } from "./BrandMark";
import { primaryNav, secondaryNav, type NavItem } from "./nav";

type Props = { mode: "rail" | "sidebar"; onNavigate?(): void };

export function SideNav({ mode, onNavigate }: Props) {
  const { c, pref, setPref } = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const pathname = usePathname();
  const { user } = useUser();
  const { signOut } = useClerk();
  const rail = mode === "rail";
  const go = (item: NavItem) => {
    onNavigate?.();
    if (item.url !== pathname) router.navigate(item.url);
  };
  const fullName = user?.fullName ?? "";
  const initials = (fullName || "?").split(" ").map((p) => p[0]).slice(0, 2).join("");

  return (
    <ScrollView style={{ backgroundColor: c.bg }} contentContainerStyle={[styles.side, { paddingBottom: 16 + insets.bottom }, rail && styles.center]}>
      <View style={[styles.brand, { borderBottomColor: c.wall }, rail && styles.brandRail]}>
        <BrandMark />
        {!rail && (
          <View>
            <Text style={styles.brandName}>BSFLY</Text>
            <Text variant="caption" color="text2" style={styles.brandSub}>
              Larvae drawer monitor
            </Text>
          </View>
        )}
      </View>
      <Group label="Farm" rail={rail} items={primaryNav} pathname={pathname} onGo={go} />
      <Group label="More" rail={rail} items={secondaryNav} pathname={pathname} onGo={go} />
      <View style={[styles.foot, rail && styles.footRail]}>
        {!rail && (
          <Segmented<ThemePref>
            block
            label="Theme"
            value={pref}
            onChange={setPref}
            options={[
              { value: "system", label: "Auto" },
              { value: "light", label: "Light" },
              { value: "dark", label: "Dark" },
            ]}
          />
        )}
        {!rail && (
          <View style={styles.user}>
            <View style={[styles.avatar, { borderColor: c.borderStrong }]}>
              {user?.imageUrl ? (
                <Image source={{ uri: user.imageUrl }} style={styles.avatarImg} accessibilityIgnoresInvertColors />
              ) : (
                <Text style={styles.initials}>{initials}</Text>
              )}
            </View>
            <View style={styles.userText}>
              <Text numberOfLines={1} style={styles.userName}>
                {fullName}
              </Text>
              <Text numberOfLines={1} variant="caption" color="text2" style={styles.userMail}>
                {user?.primaryEmailAddress?.emailAddress ?? ""}
              </Text>
            </View>
          </View>
        )}
        <Link label="Sign out" icon="log-out-outline" rail={rail} active={false} inFoot onPress={() => void signOut()} />
      </View>
    </ScrollView>
  );
}

function Group({ label, rail, items, pathname, onGo }: { label: string; rail: boolean; items: NavItem[]; pathname: string; onGo(i: NavItem): void }) {
  const { c } = useTheme();
  return (
    <View accessibilityRole="menu" accessibilityLabel={label === "Farm" ? "Main" : "More"} style={[styles.group, { borderBottomColor: c.border }]}>
      {!rail && (
        <Text variant="caption" color="text2" style={styles.groupLabel}>
          {label}
        </Text>
      )}
      {items.map((item) => (
        <Link key={item.url} label={item.label} icon={item.icon} rail={rail} active={pathname === item.url} onPress={() => onGo(item)} />
      ))}
    </View>
  );
}

function Link({ label, icon, rail, active, inFoot, onPress }: { label: string; icon: IconName; rail: boolean; active: boolean; inFoot?: boolean; onPress(): void }) {
  const { c } = useTheme();
  const keyboard = useKeyboardFocusMode();
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={label}
      accessibilityState={{ selected: active }}
      onPress={onPress}
      style={(s: PressableStateCallbackType) => {
        const { hovered, focused } = s as WebPressState;
        return [
          styles.link,
          rail && styles.linkRail,
          inFoot && !rail && styles.linkFoot,
          hovered && !active && { backgroundColor: c.surface2 },
          active && { backgroundColor: c.accentSoft },
          focused && keyboard && focusRing(c),
        ];
      }}
    >
      <Icon name={icon} size={20} color={active ? "accent" : "text2"} />
      {!rail && <Text style={[styles.linkText, active ? { color: c.accent, fontFamily: "Archivo-800" } : { color: c.text }]}>{label}</Text>}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  side: { flexGrow: 1, paddingTop: 16 },
  center: { alignItems: "stretch" },
  brand: { flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 16, paddingBottom: 18, borderBottomWidth: 3 },
  brandRail: { justifyContent: "center", paddingHorizontal: 0, paddingBottom: 16 },
  brandName: { fontFamily: "ArchivoCond-800", fontSize: 20, lineHeight: 20 },
  brandSub: { marginTop: 3, fontSize: 12, lineHeight: 15 },
  group: { paddingVertical: 8, borderBottomWidth: 1 },
  groupLabel: { paddingTop: 8, paddingHorizontal: 16, paddingBottom: 4, fontSize: 12 },
  link: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 46, paddingHorizontal: 16 },
  linkRail: { justifyContent: "center", height: 52, paddingHorizontal: 0 },
  linkFoot: { marginHorizontal: -16 },
  linkText: { fontFamily: "Archivo-600", fontSize: 15, lineHeight: 20 },
  foot: { marginTop: "auto", gap: 14, paddingTop: 16, paddingHorizontal: 16 },
  footRail: { paddingHorizontal: 0 },
  user: { flexDirection: "row", alignItems: "center", gap: 10, minWidth: 0 },
  avatar: { width: 34, height: 34, borderWidth: 1, alignItems: "center", justifyContent: "center", overflow: "hidden" },
  avatarImg: { width: "100%", height: "100%" },
  initials: { fontFamily: "Archivo-800", fontSize: 13 },
  userText: { flex: 1, minWidth: 0 },
  userName: { fontFamily: "Archivo-700", fontSize: 13, lineHeight: 17 },
  userMail: { fontSize: 12, lineHeight: 15 },
});
