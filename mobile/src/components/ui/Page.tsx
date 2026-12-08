import { RefreshControl, ScrollView, StyleSheet, View, useWindowDimensions } from "react-native";
import { useState, type ReactNode } from "react";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { tokens, useTheme } from "@/theme";
import { Text } from "./Text";

type Props = {
  title: string;
  subtitle?: ReactNode;
  actions?: ReactNode;
  onRefresh?: () => Promise<unknown>;
  hideTitle?: boolean;
  children: ReactNode;
};

export function pagePadding(width: number) {
  if (width >= 1200) return { top: 32, x: 40, bottom: 56 };
  if (width >= 768) return { top: 24, x: 28, bottom: 48 };
  return { top: 12, x: width <= 380 ? 12 : 16, bottom: 28 };
}

export function Page({ title, subtitle, actions, onRefresh, hideTitle, children }: Props) {
  const { c } = useTheme();
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [refreshing, setRefreshing] = useState(false);
  const pad = pagePadding(width);
  const h1 = width >= 1200 ? 48 : width >= 768 ? 40 : 30;

  const refresh = onRefresh
    ? async () => {
        setRefreshing(true);
        try {
          await onRefresh();
        } finally {
          setRefreshing(false);
        }
      }
    : undefined;

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: c.bg }}
      contentContainerStyle={[styles.container, { maxWidth: tokens.pageMax, paddingTop: pad.top, paddingHorizontal: pad.x, paddingBottom: pad.bottom + insets.bottom }]}
      refreshControl={refresh ? <RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={c.text} colors={[c.text]} /> : undefined}
    >
      {hideTitle ? (
        <Text accessibilityRole="header" style={styles.srOnly}>
          {title}
        </Text>
      ) : (
        <View style={[styles.head, { marginBottom: width < 768 ? 18 : 28 }]}>
          <View style={styles.headText}>
            <Text accessibilityRole="header" style={{ fontFamily: "ArchivoCond-800", fontSize: h1, lineHeight: h1 * 0.95, letterSpacing: -0.02 * h1 }}>
              {title}
            </Text>
            {subtitle &&
              (typeof subtitle === "string" ? (
                <Text variant="caption" color="text2" style={styles.subtitle}>
                  {subtitle}
                </Text>
              ) : (
                subtitle
              ))}
          </View>
          {actions && <View style={styles.actions}>{actions}</View>}
        </View>
      )}
      {children}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { width: "100%", alignSelf: "center" },
  head: { flexDirection: "row", flexWrap: "wrap", alignItems: "flex-end", justifyContent: "space-between", columnGap: 20, rowGap: 12 },
  headText: { flexShrink: 1 },
  subtitle: { marginTop: 8 },
  actions: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 8 },
  srOnly: { position: "absolute", width: 1, height: 1, overflow: "hidden", opacity: 0 },
});
