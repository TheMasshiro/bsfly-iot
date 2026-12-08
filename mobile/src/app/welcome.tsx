import { useState } from "react";
import { ScrollView, StyleSheet, View, useWindowDimensions } from "react-native";
import { Redirect } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTheme } from "@/theme";
import { Text } from "@/components/ui";
import { Checkbox } from "@/components/Checkbox";
import { Terms } from "@/components/Terms";
import { BrandMark } from "@/components/shell/BrandMark";
import { useAuth } from "@/auth";
import { SignInAction } from "@/auth/SignInAction";
import { RackSection } from "@/features/rack/RackSection";

const now = Date.now();
const sample = {
  "Drawer 1": { temperature: 29.4, humidity: 64.2, leftSubstrate: 68, centerSubstrate: 64, rightSubstrate: 71, ammonia: 27.4, updatedAt: now },
  "Drawer 2": { temperature: 29.8, humidity: 66.1, leftSubstrate: null, centerSubstrate: null, rightSubstrate: null, ammonia: null, updatedAt: now },
};
const sampleControls = { "Drawer 1": { Fan: true }, "Drawer 2": { Humidifier: true } };

const features = [
  { title: "Both drawers at a glance", detail: "Temperature, humidity, substrate moisture and ammonia, drawn where each sensor sits." },
  { title: "Out of range turns red", detail: "You get an alert the moment a reading leaves its range." },
  { title: "Take over when you need to", detail: "Automatic runs the fans, heater, humidifier and pump. Switch to manual and do it yourself." },
];

export default function Welcome() {
  const { isLoaded, isSignedIn } = useAuth();
  const { c } = useTheme();
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [agreed, setAgreed] = useState(false);
  const [touched, setTouched] = useState(false);
  const [showTerms, setShowTerms] = useState(false);
  if (isLoaded && isSignedIn) return <Redirect href="/dashboard" />;

  const wide = width >= 960;
  const h1 = Math.min(76, Math.max(40, 0.12 * width));

  return (
    <ScrollView style={{ flex: 1, backgroundColor: c.bg }} contentContainerStyle={[styles.shell, { paddingTop: (wide ? 56 : 28) + insets.top, paddingBottom: 28 + insets.bottom }]}>
      <View style={[styles.grid, wide && styles.gridWide]}>
        <View style={[styles.col, wide && styles.colLeft]}>
          <View>
            <View style={[styles.brand, { borderBottomColor: c.wall }]}>
              <BrandMark size={40} />
              <Text style={styles.brandName}>BSFLY</Text>
            </View>
            <Text accessibilityRole="header" style={[styles.h1, { fontSize: h1, lineHeight: h1 * 0.92, letterSpacing: -0.02 * h1, maxWidth: h1 * 7.5 }]}>
              Watch your larvae drawers from your phone.
            </Text>
            <View style={[styles.features, { borderTopColor: c.wall }]}>
              {features.map((f) => (
                <View key={f.title} style={[styles.feature, { borderBottomColor: c.border }]}>
                  <Text style={styles.featureTitle}>{f.title}</Text>
                  <Text variant="caption" color="text2" style={styles.featureDetail}>
                    {f.detail}
                  </Text>
                </View>
              ))}
            </View>
          </View>
          <View accessibilityLabel="Sign in" style={[styles.cta, wide && styles.ctaWide]}>
            <Checkbox
              checked={agreed}
              label="I agree to the terms and conditions"
              helper="Agree to the terms before continuing"
              error={touched && !agreed ? "You must agree to the terms to continue" : undefined}
              onChange={(next) => {
                setTouched(true);
                setAgreed(next);
                if (next) setShowTerms(true);
              }}
            />
            <SignInAction disabled={!agreed} />
          </View>
        </View>
        <View accessibilityLabel="Example rack drawing" style={[styles.preview, wide && styles.previewWide]}>
          <Text style={[styles.previewNote, { borderColor: c.borderStrong, color: c.text2 }]}>Example · sample values, not your farm</Text>
          <View style={styles.previewFrame} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
            <RackSection
              readings={sample}
              controls={sampleControls}
              canControl={false}
              lockReason={null}
              busy={null}
              stale={false}
              light={{ on: true, label: "6 h 20 min left", onOpen: () => undefined }}
              onToggle={() => undefined}
            />
          </View>
        </View>
      </View>
      <Text variant="caption" color="text2" style={[styles.footer, { borderTopColor: c.border }]}>
        © {new Date().getFullYear()} Black Soldier Fly IoT
      </Text>
      <Terms open={showTerms} onClose={() => setShowTerms(false)} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  shell: { flexGrow: 1, width: "100%", maxWidth: 1180, alignSelf: "center", paddingHorizontal: 20, gap: 32 },
  grid: { gap: 32 },
  gridWide: { flexDirection: "row", columnGap: 64 },
  col: { gap: 32 },
  colLeft: { flex: 1 },
  preview: { gap: 10, minWidth: 0 },
  previewWide: { flex: 1.1, alignSelf: "flex-start" },
  previewNote: { alignSelf: "flex-start", paddingVertical: 3, paddingHorizontal: 8, borderWidth: 1, borderStyle: "dashed", fontFamily: "Archivo-700", fontSize: 12, lineHeight: 16 },
  previewFrame: { pointerEvents: "none", userSelect: "none" },
  brand: { flexDirection: "row", alignItems: "center", gap: 12, paddingBottom: 16, borderBottomWidth: 3 },
  brandName: { fontFamily: "ArchivoXCond-850", fontSize: 28, lineHeight: 30, letterSpacing: 0.56 },
  h1: { marginTop: 22, fontFamily: "ArchivoXCond-850" },
  features: { marginTop: 26, borderTopWidth: 1 },
  feature: { gap: 3, paddingVertical: 12, borderBottomWidth: 1 },
  featureTitle: { fontFamily: "Archivo-800", fontSize: 17, lineHeight: 22 },
  featureDetail: { maxWidth: 520, lineHeight: 19 },
  cta: { gap: 18 },
  ctaWide: { maxWidth: 420 },
  footer: { marginTop: "auto", paddingTop: 14, borderTopWidth: 1, fontSize: 12 },
});
