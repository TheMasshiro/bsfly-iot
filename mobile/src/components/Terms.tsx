import { useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { useTheme } from "@/theme";
import { Button, Sheet, Text } from "@/components/ui";

const SECTIONS: [string, string | string[]][] = [
  ["1. Agreement to Terms", "These Terms and Conditions govern your use of the BSFLy IoT application and related services. By installing, accessing, or using the App, you agree to be bound by these Terms."],
  ["2. Purpose and Academic Use", "The App was developed as part of an academic capstone project. It is provided for demonstration, evaluation, and research purposes only and is not intended for commercial or mission-critical use."],
  ["3. Eligibility", "The App is intended for users aged 18 years and above. By using the App, you confirm that you meet this requirement."],
  ["4. License", "The App’s source code is licensed under the MIT License. Users are permitted to use, copy, modify, and distribute the software in accordance with the terms of the MIT License. A copy of the license is provided with the App’s source code."],
  ["5. Privacy and Data", "The App may collect limited technical data, such as device identifiers and anonymous usage information, solely for functionality and academic evaluation. No sensitive personal data is intentionally collected."],
  ["6. Prohibited Use", ["You agree not to:", "Use the App for unlawful purposes", "Attempt to disrupt or compromise system security", "Use the App in any manner that could cause harm to people, property, or data"]],
  ["7. Intellectual Property and Authorship", "All original content, system design, and documentation associated with the App were created by the author as part of an academic requirement. Third-party libraries or tools remain the property of their respective owners and are used under their applicable licenses."],
  ["8. Limitations of Use", "The App is provided for educational and experimental purposes only. The author makes no guarantees regarding accuracy, reliability, or availability. The App must not be relied upon for professional, safety-critical, or real-world operational decisions."],
  ["9. Warranty Disclaimer", "THE APP IS PROVIDED “AS IS,” WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO WARRANTIES OF MERCHANTABILITY OR FITNESS FOR A PARTICULAR PURPOSE."],
  ["10. Limitation of Liability", "To the maximum extent permitted by law, the author shall not be liable for any direct or indirect damages arising from the use or inability to use the App."],
  ["11. Termination", "Access to the App may be suspended or terminated if these Terms are violated or if continued use is deemed inappropriate for academic purposes."],
  ["12. Changes to Terms", "These Terms may be updated as part of academic revisions or improvements to the project. Continued use of the App constitutes acceptance of the updated Terms."],
  ["13. Contact", "For academic or project-related inquiries, contact: johnc.vicente1@gmail.com"],
];

export function Terms({ open, onClose }: { open: boolean; onClose(): void }) {
  const { c } = useTheme();
  const [asking, setAsking] = useState(false);
  const close = () => {
    setAsking(false);
    onClose();
  };
  return (
    <Sheet open={open} side="bottom" label="Terms and Conditions" onClose={() => setAsking(true)}>
      <View style={[styles.bar, { borderBottomColor: c.border }]}>
        <Text accessibilityRole="header" variant="title" style={styles.barTitle}>
          Terms and Conditions
        </Text>
        <Button kind="quiet" label="Close" onPress={() => setAsking(true)} />
      </View>
      {asking && (
        <View accessibilityRole="alert" style={[styles.ask, { backgroundColor: c.surface2, borderBottomColor: c.border }]}>
          <Text style={styles.askText}>Agree to Terms and Conditions?</Text>
          <View style={styles.askActions}>
            <Button kind="primary" small label="Yes" onPress={close} />
            <Button kind="outline" small label="No" onPress={() => setAsking(false)} />
          </View>
        </View>
      )}
      <ScrollView contentContainerStyle={styles.body}>
        {SECTIONS.map(([h, p]) => (
          <View key={h}>
            <Text style={styles.h}>{h}</Text>
            {(Array.isArray(p) ? p : [p]).map((line, i) => (
              <Text key={line} variant="caption" color="text2" style={[styles.p, Array.isArray(p) && i > 0 && styles.li]}>
                {Array.isArray(p) && i > 0 ? "• " + line : line}
              </Text>
            ))}
          </View>
        ))}
      </ScrollView>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", minHeight: 56, paddingLeft: 16, paddingRight: 4, borderBottomWidth: 1 },
  barTitle: { flexShrink: 1 },
  ask: { gap: 10, padding: 16, borderBottomWidth: 1 },
  askText: { fontFamily: "Archivo-700" },
  askActions: { flexDirection: "row", gap: 8 },
  body: { padding: 16, paddingBottom: 32 },
  h: { marginTop: 24, marginBottom: 6, fontFamily: "ArchivoCond-800", fontSize: 17, lineHeight: 20 },
  p: { marginBottom: 8, maxWidth: 560, lineHeight: 21 },
  li: { paddingLeft: 12 },
});
