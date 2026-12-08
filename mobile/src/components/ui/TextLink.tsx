import { Linking, Pressable, StyleSheet, type PressableStateCallbackType } from "react-native";
import { useTheme } from "@/theme";
import { useKeyboardFocusMode } from "@/platform/focusVisible";
import { Text } from "./Text";
import { focusRing, type WebPressState } from "./focusRing";

type Props = { label: string } & ({ href: string; onPress?: never } | { onPress(): void; href?: never });

export function TextLink({ href, label, onPress }: Props) {
  const { c } = useTheme();
  const keyboard = useKeyboardFocusMode();
  return (
    <Pressable
      accessibilityRole={href ? "link" : "button"}
      accessibilityLabel={label}
      onPress={() => (href ? void Linking.openURL(href) : onPress?.())}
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
