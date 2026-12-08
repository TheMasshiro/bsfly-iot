import { useState } from "react";
import { ScrollView, StyleSheet, View, useWindowDimensions } from "react-native";
import { Redirect, useRouter } from "expo-router";
import Animated, { ZoomIn, useReducedMotion } from "react-native-reanimated";
import { useEnter } from "@/components/motion";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTheme } from "@/theme";
import { Button, Icon, Text, TextLink } from "@/components/ui";
import { Checkbox } from "@/components/Checkbox";
import { Terms } from "@/components/Terms";
import { TERMS_UPDATED, useTermsAcceptance } from "@/features/terms/terms";
import { BrandMark } from "@/components/shell/BrandMark";
import { useAuth } from "@/auth";
import { RackSection } from "@/features/rack/RackSection";

const now = Date.now();
const sample = {
  "Drawer 1": { temperature: 29.4, humidity: 64.2, leftSubstrate: 68, centerSubstrate: 64, rightSubstrate: 71, ammonia: 27.4, updatedAt: now },
  "Drawer 2": { temperature: 29.8, humidity: 66.1, leftSubstrate: null, centerSubstrate: null, rightSubstrate: null, ammonia: null, updatedAt: now },
};
const longDate = (at: number) => new Date(at).toLocaleDateString(undefined, { year: "numeric", month: "long", day: "numeric" });
const sampleControls = { "Drawer 1": { Fan: true }, "Drawer 2": { Humidifier: true } };

const features = [
  { title: "Both drawers at a glance", detail: "Temperature, humidity, substrate moisture and ammonia, drawn where each sensor sits." },
  { title: "Out of range turns red", detail: "You get an alert the moment a reading leaves its range." },
  { title: "Take over when you need to", detail: "Automatic runs the fans, heater, humidifier and pump. Switch to manual and do it yourself." },
];

export default function Welcome() {
  const { isLoaded, isSignedIn } = useAuth();
  const router = useRouter();
  const enter = useEnter();
  const reduce = useReducedMotion();
  const { c } = useTheme();
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const terms = useTermsAcceptance();
  const [touched, setTouched] = useState(false);
  const [sheet, setSheet] = useState<"agree" | "read" | null>(null);
  if (isLoaded && isSignedIn) return <Redirect href="/dashboard" />;

  const wide = width >= 960;
  const h1 = Math.min(76, Math.max(40, 0.12 * width));

  return (
    <ScrollView style={{ flex: 1, backgroundColor: c.bg }} contentContainerStyle={[styles.shell, { paddingTop: (wide ? 56 : 28) + insets.top, paddingBottom: 28 + insets.bottom }]}>
      <View style={[styles.grid, wide && styles.gridWide]}>
        <View style={[styles.col, wide && styles.colLeft]}>
          <View>
            <View style={[styles.brand, { borderBottomColor: c.wall }]}>
              <Animated.View entering={reduce ? undefined : ZoomIn.springify().damping(12)}>
                <BrandMark size={40} />
              </Animated.View>
              <Text style={styles.brandName}>BSFLY</Text>
            </View>
            <Animated.View entering={enter(1)}>
            <Text accessibilityRole="header" style={[styles.h1, { fontSize: h1, lineHeight: h1 * 0.92, letterSpacing: -0.02 * h1, maxWidth: h1 * 7.5 }]}>
              Watch your larvae drawers from your phone.
            </Text>
            </Animated.View>
            <View style={[styles.features, { borderTopColor: c.wall }]}>
              {features.map((f, i) => (
                <Animated.View key={f.title} entering={enter(2 + i)} style={[styles.feature, { borderBottomColor: c.border }]}>
                  <Text style={styles.featureTitle}>{f.title}</Text>
                  <Text variant="caption" color="text2" style={styles.featureDetail}>
                    {f.detail}
                  </Text>
                </Animated.View>
              ))}
            </View>
          </View>
          <Animated.View entering={enter(5)} accessibilityLabel="Sign in" style={[styles.cta, wide && styles.ctaWide]}>
            {terms.accepted ? (
              <Animated.View entering={enter(0)} style={styles.agreed}>
                <Icon name="checkmark-circle-outline" size={20} color="text2" />
                <View style={styles.agreedBody}>
                  <Text color="text2" style={styles.agreedText}>
                    {terms.acceptedAt ? `You agreed to the terms on ${longDate(terms.acceptedAt)}.` : "You agreed to the terms."}
                  </Text>
                  <TextLink label="Read them" onPress={() => setSheet("read")} />
                </View>
              </Animated.View>
            ) : (
              <Checkbox
                checked={false}
                label="I agree to the terms and conditions"
                helper={terms.outdated ? `The terms changed on ${TERMS_UPDATED}. Read and agree to them again.` : "Read and agree to the terms before continuing"}
                error={touched ? "You must agree to the terms to continue" : undefined}
                onChange={() => setSheet("agree")}
              />
            )}
            <View style={styles.actions}>
              <Button block label="Sign in" disabled={!terms.accepted} onPress={() => router.push("/sign-in")} />
              <Button block kind="outline" label="Create an account" disabled={!terms.accepted} onPress={() => router.push("/sign-up")} />
            </View>
          </Animated.View>
        </View>
        <Animated.View entering={enter(3)} accessibilityLabel="Example rack drawing" style={[styles.preview, wide && styles.previewWide]}>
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
        </Animated.View>
      </View>
      <Text variant="caption" color="text2" style={[styles.footer, { borderTopColor: c.border }]}>
        © {new Date().getFullYear()} Black Soldier Fly IoT
      </Text>
      <Terms
        open={sheet !== null}
        onClose={() => {
          if (sheet === "agree") setTouched(true);
          setSheet(null);
        }}
        onAgree={
          sheet === "agree"
            ? () => {
                terms.accept();
                setSheet(null);
              }
            : undefined
        }
      />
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
  actions: { gap: 10 },
  agreed: { flexDirection: "row", alignItems: "flex-start", gap: 10 },
  agreedBody: { flex: 1, minWidth: 0 },
  agreedText: { fontFamily: "Archivo-600" },
  ctaWide: { maxWidth: 420 },
  footer: { marginTop: "auto", paddingTop: 14, borderTopWidth: 1, fontSize: 12 },
});
