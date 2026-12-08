import { useEffect, useState } from "react";
import { ActivityIndicator, Platform, StyleSheet, View } from "react-native";
import { Redirect, useRouter } from "expo-router";
import { useTheme } from "@/theme";
import { Button, Text } from "@/components/ui";
import { useAuth, useClerk } from "@/auth";

export default function SsoCallback() {
  const { c } = useTheme();
  const router = useRouter();
  const clerk = useClerk();
  const { isSignedIn } = useAuth();
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (Platform.OS !== "web") return;
    const first = setTimeout(() => {
      clerk.handleRedirectCallback({ signInFallbackRedirectUrl: "/dashboard", signUpFallbackRedirectUrl: "/dashboard" }).catch(() => setFailed(true));
    }, 0);
    return () => clearTimeout(first);
  }, [clerk]);

  if (isSignedIn) return <Redirect href="/dashboard" />;
  if (Platform.OS !== "web") return <Redirect href="/" />;

  return (
    <View style={[styles.wrap, { backgroundColor: c.bg }]}>
      {failed ? (
        <>
          <Text style={styles.title}>{"Google sign-in didn't finish"}</Text>
          <Button kind="outline" label="Back to sign in" onPress={() => router.replace("/sign-in")} />
        </>
      ) : (
        <>
          <ActivityIndicator color={c.text} />
          <Text color="text2">Finishing sign-in…</Text>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, alignItems: "center", justifyContent: "center", gap: 14, padding: 24 },
  title: { fontFamily: "Archivo-800", fontSize: 20, lineHeight: 24 },
});
