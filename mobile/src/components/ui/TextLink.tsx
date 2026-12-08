import { Linking, Pressable, StyleSheet, type PressableStateCallbackType } from "react-native";
import { useTheme } from "@/theme";
import { useKeyboardFocusMode } from "@/platform/focusVisible";
import { Text } from "./Text";
import { focusRing, type WebPressState } from "./focusRing";

export function TextLink({ href, label }: { href: string; label: string }) {
  const { c } = useTheme();
  const keyboard = useKeyboardFocusMode();
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={label}
      onPress={() => void Linking.openURL(href)}
      style={(s: PressableStateCallbackType) => [styles.hit, (s as WebPressState).focused && keyboard && focusRing(c)]}
    >
      <Text style={[styles.text, { color: c.accent }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  hit: { alignSelf: "flex-start", minHeight: 44, justifyContent: "center" },
  text: { fontFamily: "Archivo-700", fontSize: 13, lineHeight: 17, textDecorationLine: "underline" },
});
