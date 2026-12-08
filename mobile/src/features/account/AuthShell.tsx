import type { ReactNode } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from "react-native";
import { Redirect, useRouter, type Href } from "expo-router";
import Animated from "react-native-reanimated";
import { useEnter } from "@/components/motion";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTheme } from "@/theme";
import { Banner, Text, TextLink } from "@/components/ui";
import { BrandMark } from "@/components/shell/BrandMark";
import { useAuth } from "@/auth";
import { useTermsAcceptance } from "@/features/terms/terms";

type Props = { title: string; lead?: string; error?: string | null; back?: Href; onBack?(): void; children: ReactNode };

export function AuthShell({ title, lead, error, back = "/welcome", onBack, children }: Props) {
  const { c } = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { isLoaded, isSignedIn } = useAuth();
  const terms = useTermsAcceptance();
  const enter = useEnter();
  if (isLoaded && isSignedIn) return <Redirect href="/dashboard" />;
  if (!terms.accepted) return <Redirect href="/welcome" />;

  const goBack = () => {
    if (onBack) onBack();
    else if (router.canGoBack()) router.back();
    else router.replace(back);
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={[styles.fill, { backgroundColor: c.bg }]}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={[styles.shell, { paddingTop: 24 + insets.top, paddingBottom: 32 + insets.bottom }]}>
        <View style={styles.column}>
          <View style={[styles.brand, { borderBottomColor: c.wall }]}>
            <BrandMark size={32} />
            <Text style={styles.brandName}>BSFLY</Text>
            <View style={styles.spacer} />
            <TextLink label="Back" onPress={goBack} />
          </View>
          <Animated.View key={title} entering={enter(0)}>
            <Text accessibilityRole="header" style={styles.title}>
              {title}
            </Text>
            {lead && (
              <Text color="text2" style={styles.lead}>
                {lead}
              </Text>
            )}
          </Animated.View>
          {error && (
            <Animated.View key={error} entering={enter(0)} style={styles.banner}>
              <Banner tone="crit" icon="alert-circle" message={error} />
            </Animated.View>
          )}
          <Animated.View key={title + "-body"} entering={enter(1)} style={styles.body}>
            {children}
          </Animated.View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

export function OrDivider() {
  const { c } = useTheme();
  return (
    <View style={styles.or} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <View style={[styles.rule, { backgroundColor: c.border }]} />
      <Text variant="caption" color="text2" style={styles.orText}>
        or
      </Text>
      <View style={[styles.rule, { backgroundColor: c.border }]} />
    </View>
  );
}

export function FooterLink({ prompt, label, onPress }: { prompt: string; label: string; onPress(): void }) {
  const { c } = useTheme();
  return (
    <View style={[styles.footer, { borderTopColor: c.border }]}>
      <Text color="text2" style={styles.footerText}>
        {prompt}
      </Text>
      <TextLink label={label} onPress={onPress} />
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  shell: { flexGrow: 1, paddingHorizontal: 20 },
  column: { width: "100%", maxWidth: 440, alignSelf: "center" },
  brand: { flexDirection: "row", alignItems: "center", gap: 10, paddingBottom: 12, borderBottomWidth: 3 },
  brandName: { fontFamily: "ArchivoXCond-850", fontSize: 24, lineHeight: 26, letterSpacing: 0.48 },
  spacer: { flex: 1 },
  title: { marginTop: 28, fontFamily: "ArchivoXCond-850", fontSize: 44, lineHeight: 42, letterSpacing: -0.6 },
  lead: { marginTop: 10, fontSize: 16, lineHeight: 23 },
  banner: { marginTop: 20 },
  body: { marginTop: 24, gap: 16 },
  or: { flexDirection: "row", alignItems: "center", gap: 12, marginVertical: 4 },
  rule: { flex: 1, height: 1 },
  orText: { fontFamily: "Archivo-700" },
  footer: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", columnGap: 8, marginTop: 8, paddingTop: 8, borderTopWidth: 1 },
  footerText: { fontSize: 14 },
});
