import { StyleSheet, View, useWindowDimensions } from "react-native";
import { Redirect, Stack } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTheme, tokens } from "@/theme";
import { useAuth } from "@/auth";
import { AppHeader, BottomNav, LiveSync, ShellProvider, SideNav, shellMode } from "@/components/shell";

export default function AppLayout() {
  const { isLoaded, isSignedIn } = useAuth();
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const { c } = useTheme();
  if (!isLoaded) return null;
  if (!isSignedIn) return <Redirect href="/welcome" />;
  const mode = shellMode(width);

  return (
    <ShellProvider>
      <LiveSync />
      <View style={[styles.root, { backgroundColor: c.bg, flexDirection: mode === "phone" ? "column" : "row" }]}>
        {mode !== "phone" && (
          <View testID="side-nav" style={[styles.side, { width: mode === "rail" ? tokens.rail : tokens.sidebar, borderRightColor: c.border, paddingTop: insets.top }]}>
            <SideNav mode={mode} />
          </View>
        )}
        <View style={styles.main}>
          <View style={{ paddingTop: insets.top, backgroundColor: c.bg }}>
            <AppHeader />
          </View>
          <View style={styles.main}>
            <Stack screenOptions={{ headerShown: false, animation: "none", contentStyle: { backgroundColor: c.bg } }} />
          </View>
          {mode === "phone" && <BottomNav />}
        </View>
      </View>
    </ShellProvider>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  side: { borderRightWidth: 1 },
  main: { flex: 1, minWidth: 0 },
});
