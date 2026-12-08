import { Pressable, ScrollView, StyleSheet, View, type PressableStateCallbackType } from "react-native";
import type { ReactNode } from "react";
import { useTheme } from "@/theme";
import { useKeyboardFocusMode } from "@/platform/focusVisible";
import { Button } from "./Button";
import { Icon } from "./Icon";
import { Sheet } from "./Sheet";
import { Text } from "./Text";
import { focusRing, type WebPressState } from "./focusRing";

type DialogProps = { open: boolean; onClose(): void; title: string; children: ReactNode };

export function Dialog({ open, onClose, title, children }: DialogProps) {
  const { c } = useTheme();
  const keyboard = useKeyboardFocusMode();
  return (
    <Sheet open={open} onClose={onClose} side="bottom" label={title}>
      <View style={[styles.head, { borderBottomColor: c.wall }]}>
        <Text accessibilityRole="header" variant="title" style={styles.title}>
          {title}
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Close"
          onPress={onClose}
          hitSlop={6}
          style={(s: PressableStateCallbackType) => [styles.close, (s as WebPressState).focused && keyboard && focusRing(c)]}
        >
          <Icon name="close" size={22} />
        </Pressable>
      </View>
      <ScrollView contentContainerStyle={styles.body}>{children}</ScrollView>
    </Sheet>
  );
}

type ConfirmProps = {
  open: boolean;
  title: string;
  message?: string;
  confirm: string;
  danger?: boolean;
  onConfirm(): void;
  onClose(): void;
};

export function Confirm({ open, title, message, confirm, danger, onConfirm, onClose }: ConfirmProps) {
  return (
    <Dialog open={open} onClose={onClose} title={title}>
      {message && <Text color="text2">{message}</Text>}
      <View style={styles.actions}>
        <Button kind="outline" label="Cancel" onPress={onClose} />
        <Button
          kind={danger ? "danger" : "primary"}
          label={confirm}
          onPress={() => {
            onClose();
            onConfirm();
          }}
        />
      </View>
    </Dialog>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12, paddingLeft: 20, paddingRight: 8, minHeight: 56, borderBottomWidth: 1 },
  title: { flexShrink: 1 },
  close: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  body: { padding: 20, gap: 14 },
  actions: { flexDirection: "row", flexWrap: "wrap", justifyContent: "flex-end", gap: 8, marginTop: 6 },
});
