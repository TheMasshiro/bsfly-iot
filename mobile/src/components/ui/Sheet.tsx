import { Modal, Pressable, StyleSheet, View, useWindowDimensions } from "react-native";
import Animated, { FadeIn, FadeOut, SlideInDown, SlideInLeft, SlideInRight } from "react-native-reanimated";
import type { ReactNode } from "react";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { tokens, useTheme } from "@/theme";

type Props = { open: boolean; onClose(): void; side: "bottom" | "left" | "right"; label?: string; children: ReactNode };

export function Sheet({ open, onClose, side, label, children }: Props) {
  const { c, overlayShadow } = useTheme();
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const dialog = side === "bottom" && width >= 768;
  const enter = dialog ? FadeIn : side === "bottom" ? SlideInDown : side === "left" ? SlideInLeft : SlideInRight;

  return (
    <Modal testID="sheet-modal" transparent visible={open} onRequestClose={onClose} animationType="none" statusBarTranslucent>
      <View style={[styles.root, dialog ? styles.center : side === "bottom" ? styles.bottom : side === "left" ? styles.left : styles.right]}>
        <Animated.View entering={FadeIn.duration(200)} exiting={FadeOut.duration(150)} style={[StyleSheet.absoluteFill, styles.scrim]}>
          <Pressable testID="sheet-scrim" accessibilityRole="button" accessibilityLabel="Close" onPress={onClose} style={StyleSheet.absoluteFill} />
        </Animated.View>
        <Animated.View
          entering={enter.duration(240).easing(tokens.ease)}
          accessibilityViewIsModal
          accessibilityLabel={label}
          style={[
            { backgroundColor: c.surface, boxShadow: overlayShadow },
            dialog
              ? styles.dialog
              : side === "bottom"
                ? [styles.bottomPanel, { paddingBottom: insets.bottom }]
                : [styles.sidePanel, { paddingTop: insets.top, paddingBottom: insets.bottom }],
          ]}
        >
          {children}
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  scrim: { backgroundColor: "rgba(10, 12, 14, 0.45)" },
  bottom: { justifyContent: "flex-end" },
  center: { justifyContent: "center", alignItems: "center", padding: 24 },
  left: { flexDirection: "row", justifyContent: "flex-start" },
  right: { flexDirection: "row", justifyContent: "flex-end" },
  dialog: { width: "100%", maxWidth: 560, maxHeight: "90%" },
  bottomPanel: { maxHeight: "90%" },
  sidePanel: { width: "85%", maxWidth: 320, height: "100%" },
});
