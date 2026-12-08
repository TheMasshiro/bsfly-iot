import { useState } from "react";
import { Linking, Pressable, StyleSheet, View, useWindowDimensions, type PressableStateCallbackType } from "react-native";
import Constants from "expo-constants";
import { useTheme } from "@/theme";
import { Card, Icon, Page, Text, TextLink, focusRing, type IconName, type WebPressState } from "@/components/ui";
import { useKeyboardFocusMode } from "@/platform/focusVisible";
import { Terms } from "@/components/Terms";

const APP_VERSION = Constants.expoConfig?.version ?? "1.0.0";

const researchers = ["Advincula, Kristine Joy B.", "Bugarin, Jethro Daniel D.", "Dagsaan, Jed", "Farrales, Mark Niel S.", "Maggay, Nigel Bennett", "Vicente, John Christian"];

const stack = [
  { label: "Frontend", value: "React Native, Expo, TypeScript" },
  { label: "Backend", value: "Node.js, Express, PostgreSQL" },
  { label: "Hardware", value: "ESP32, DHT11/DHT22, MQ-137, substrate moisture sensors" },
];

const links: { href: string; icon: IconName; title: string; detail: string }[] = [
  { href: "https://github.com/TheMasshiro/bsfly-iot/issues", icon: "bug-outline", title: "Report an issue", detail: "Open a GitHub issue" },
  { href: "https://github.com/TheMasshiro/bsfly-iot/blob/main/README.md", icon: "document-text-outline", title: "Documentation", detail: "Setup guide and usage instructions" },
  { href: "https://github.com/TheMasshiro/bsfly-iot", icon: "logo-github", title: "Source code", detail: "View on GitHub" },
  { href: "https://github.com/TheMasshiro/bsfly-iot/blob/main/LICENSE", icon: "ribbon-outline", title: "MIT License", detail: "Open source software" },
];

function LinkRow({ href, icon, title, detail, onPress }: Omit<(typeof links)[number], "href"> & { href?: string; onPress?(): void }) {
  const { c } = useTheme();
  const keyboard = useKeyboardFocusMode();
  return (
    <Pressable
      accessibilityRole={href ? "link" : "button"}
      accessibilityLabel={`${title}, ${detail}`}
      onPress={() => (href ? void Linking.openURL(href) : onPress?.())}
      style={(s: PressableStateCallbackType) => [styles.linkRow, { borderBottomColor: c.border }, (s as WebPressState).focused && keyboard && focusRing(c)]}
    >
      {(s: PressableStateCallbackType) => (
        <>
          <Icon name={icon} size={20} color="text2" />
          <View style={styles.linkText}>
            <Text style={[styles.linkTitle, (s as WebPressState).hovered && styles.underline]}>{title}</Text>
            <Text color="text2" style={styles.small}>
              {detail}
            </Text>
          </View>
          <Icon name="chevron-forward" size={18} color="text2" />
        </>
      )}
    </Pressable>
  );
}

export default function About() {
  const { c } = useTheme();
  const { width } = useWindowDimensions();
  const two = width >= 768;
  const name = Math.min(56, Math.max(34, 0.09 * width));
  const [termsOpen, setTermsOpen] = useState(false);

  return (
    <Page title="About" subtitle="What the system does, who built it, and where to get help.">
      <View style={[styles.grid, two && styles.gridTwo]}>
        <View style={styles.wide}>
          <Card>
            <Text style={{ fontFamily: "ArchivoXCond-850", fontSize: name, lineHeight: name * 0.95 }}>Black Soldier Fly IoT</Text>
            <Text tabular variant="caption" color="text2" style={styles.version}>
              {`Version ${APP_VERSION}`}
            </Text>
            <Text style={styles.intro}>
              Monitors temperature, humidity, substrate moisture and ammonia in the larvae drawers. Lets you switch the fans, heater, humidifier, pump and light from your phone.
            </Text>
          </Card>
        </View>

        <View style={[styles.cell, two && styles.half]}>
          <Card title="Team">
            <View>
              <View style={styles.label}>
                <Icon name="person-outline" size={16} color="text2" />
                <Text variant="caption" color="text2" style={styles.labelText}>
                  Developer
                </Text>
              </View>
              <Text style={styles.person}>John Christian Vicente</Text>
              <View style={styles.contact}>
                <TextLink href="mailto:johnc.vicente1@gmail.com" label="johnc.vicente1@gmail.com" />
                <TextLink href="https://github.com/TheMasshiro" label="@TheMasshiro" />
              </View>
            </View>
            <View style={styles.block}>
              <View style={styles.label}>
                <Icon name="people-outline" size={16} color="text2" />
                <Text variant="caption" color="text2" style={styles.labelText}>
                  Research team
                </Text>
                <Text tabular variant="caption" color="text2" style={styles.labelText}>
                  {researchers.length}
                </Text>
              </View>
              <View style={[styles.list, { borderTopColor: c.border }]}>
                {researchers.map((r) => (
                  <Text key={r} style={[styles.listItem, { borderBottomColor: c.border }]}>
                    {r}
                  </Text>
                ))}
              </View>
            </View>
          </Card>
        </View>

        <View style={[styles.cell, two && styles.half]}>
          <Card title="Technology">
            {stack.map((s, i) => (
              <View key={s.label} style={[styles.stackRow, { borderBottomColor: c.border }, i === 0 && { borderTopWidth: 1, borderTopColor: c.border }]}>
                <Text color="text2" style={[styles.small, styles.bold]}>
                  {s.label}
                </Text>
                <Text>{s.value}</Text>
              </View>
            ))}
          </Card>
        </View>

        <View style={[styles.cell, two && styles.half]}>
          <Card title="Links">
            <View style={[styles.list, { borderTopColor: c.border }]}>
              {links.map((l) => (
                <LinkRow key={l.title} {...l} />
              ))}
              <LinkRow icon="shield-checkmark-outline" title="Terms and conditions" detail="Privacy, cookies and how the app may be used" onPress={() => setTermsOpen(true)} />
            </View>
          </Card>
        </View>
      </View>

      <Text color="text2" style={[styles.footer, { borderTopColor: c.border }]}>
        {`© ${new Date().getFullYear()} Black Soldier Fly IoT`}
      </Text>
      <Terms open={termsOpen} onClose={() => setTermsOpen(false)} />
    </Page>
  );
}

const styles = StyleSheet.create({
  grid: { gap: 28 },
  gridTwo: { flexDirection: "row", flexWrap: "wrap", columnGap: 28, rowGap: 32, alignItems: "flex-start" },
  wide: { width: "100%" },
  cell: { minWidth: 0 },
  half: { flexGrow: 1, flexBasis: 320 },
  version: { marginTop: 8, fontFamily: "Archivo-700" },
  intro: { marginTop: 14, maxWidth: 620, fontSize: 17, lineHeight: 25 },
  block: { marginTop: 20 },
  label: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 6 },
  labelText: { fontFamily: "Archivo-700" },
  person: { fontFamily: "Archivo-800", fontSize: 20, lineHeight: 24 },
  contact: { flexDirection: "row", flexWrap: "wrap", columnGap: 16, marginTop: 2 },
  list: { borderTopWidth: 1 },
  listItem: { paddingVertical: 7, borderBottomWidth: 1 },
  stackRow: { gap: 2, paddingVertical: 9, borderBottomWidth: 1 },
  small: { fontSize: 12, lineHeight: 16 },
  bold: { fontFamily: "Archivo-700" },
  linkRow: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 56, borderBottomWidth: 1 },
  linkText: { flex: 1, minWidth: 0, gap: 1 },
  linkTitle: { fontFamily: "Archivo-700", fontSize: 15, lineHeight: 19 },
  underline: { textDecorationLine: "underline" },
  footer: { marginTop: 40, paddingTop: 12, borderTopWidth: 1, fontSize: 12, lineHeight: 16 },
});
