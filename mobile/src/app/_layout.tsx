import "@/platform/polyfills";
import { useEffect, useState } from "react";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { ClerkProvider } from "@/auth";
import { tokenCache } from "@/auth/tokenCache";
import { env } from "@/config/env";
import { STORAGE_KEYS } from "@/config/storage";
import { storage } from "@/platform/storage";
import { ThemeProvider, useAppFonts, useTheme } from "@/theme";
import { ToastProvider } from "@/components/ui";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { LifeCycleProvider } from "@/context/LifeCycleContext";
import { DeviceProvider } from "@/context/DeviceContext";
import { NotificationProvider } from "@/context/NotificationContext";
import { installDemo } from "@/demo/install";

if (env.demo) installDemo();
SplashScreen.preventAutoHideAsync().catch(() => undefined);

const HYDRATE = ["bsfly_cache_", "bsfly-theme", "demo-", STORAGE_KEYS.DEVICE_ID, STORAGE_KEYS.TERMS];

export default function RootLayout() {
  const fonts = useAppFonts();
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    storage
      .hydrate(HYDRATE)
      .catch(() => undefined)
      .finally(() => setHydrated(true));
  }, []);

  const ready = fonts && hydrated;
  useEffect(() => {
    if (ready) SplashScreen.hideAsync().catch(() => undefined);
  }, [ready]);

  if (!ready) return null;

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <ClerkProvider publishableKey={env.clerkKey} tokenCache={tokenCache}>
          <ThemeProvider>
            <ToastProvider>
              <ErrorBoundary>
                <LifeCycleProvider>
                  <DeviceProvider>
                    <NotificationProvider>
                      <Routes />
                    </NotificationProvider>
                  </DeviceProvider>
                </LifeCycleProvider>
              </ErrorBoundary>
            </ToastProvider>
          </ThemeProvider>
        </ClerkProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

function Routes() {
  const { c } = useTheme();
  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: c.bg } }} />;
}
