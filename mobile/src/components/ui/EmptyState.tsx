import { StyleSheet, View } from "react-native";
import type { ReactNode } from "react";
import { Icon, type IconName } from "./Icon";
import { Text } from "./Text";

type Props = { icon?: IconName; title: string; children?: ReactNode; action?: ReactNode };

export function EmptyState({ icon, title, children, action }: Props) {
  return (
    <View style={styles.wrap}>
      {icon && <Icon name={icon} size={28} color="text2" />}
      <Text accessibilityRole="header" style={styles.title}>
        {title}
      </Text>
      {children &&
        (typeof children === "string" ? (
          <Text color="text2" style={styles.body}>
            {children}
          </Text>
        ) : (
          children
        ))}
      {action && <View style={styles.action}>{action}</View>}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: "flex-start", gap: 10, paddingTop: 28, paddingBottom: 8 },
  title: { fontFamily: "ArchivoCond-800", fontSize: 20, lineHeight: 22 },
  body: { maxWidth: 360 },
  action: { marginTop: 6 },
});
