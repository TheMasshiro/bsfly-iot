import { ScrollView, StyleSheet, View, useWindowDimensions } from "react-native";
import { useTheme } from "@/theme";
import { Button, Sheet, Text } from "@/components/ui";
import { TERMS_SECTIONS, TERMS_UPDATED } from "@/features/terms/terms";

type Props = { open: boolean; onClose(): void; onAgree?(): void };

export function Terms({ open, onClose, onAgree }: Props) {
  const { c } = useTheme();
  const { width } = useWindowDimensions();
  const phone = width < 480;
  return (
    <Sheet open={open} side="bottom" label="Terms and Conditions" onClose={onClose}>
      <View style={[styles.bar, { borderBottomColor: c.border }]}>
        <View style={styles.barText}>
          <Text accessibilityRole="header" variant="title">
            Terms and Conditions
          </Text>
          <Text variant="caption" color="text2">{`Last updated ${TERMS_UPDATED}`}</Text>
        </View>
        <Button kind="quiet" label="Close" onPress={onClose} />
      </View>
      <ScrollView contentContainerStyle={styles.body}>
        {TERMS_SECTIONS.map(([h, p]) => (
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
      {onAgree && (
        <View style={[styles.actions, { borderTopColor: c.border }]}>
          <View style={phone && styles.grow}>
            <Button kind="outline" block={phone} label="Not now" onPress={onClose} />
          </View>
          <View style={phone && styles.grow}>
            <Button kind="primary" block={phone} label="I agree" onPress={onAgree} />
          </View>
        </View>
      )}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", minHeight: 56, paddingVertical: 8, paddingLeft: 16, paddingRight: 4, borderBottomWidth: 1 },
  barText: { flexShrink: 1, gap: 2 },
  body: { padding: 16, paddingBottom: 32 },
  h: { marginTop: 24, marginBottom: 6, fontFamily: "ArchivoCond-800", fontSize: 17, lineHeight: 20 },
  p: { marginBottom: 8, maxWidth: 560, lineHeight: 21 },
  li: { paddingLeft: 12 },
  actions: { flexDirection: "row", justifyContent: "flex-end", gap: 8, padding: 16, borderTopWidth: 1 },
  grow: { flex: 1 },
});
