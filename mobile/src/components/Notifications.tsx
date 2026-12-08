import { useMemo, useState } from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { useTheme } from "@/theme";
import { Button, EmptyState, Icon, Segmented, StatusPill, Text } from "@/components/ui";
import { useNotification } from "@/context/NotificationContext";
import type { Status } from "@/lib/status";

type Drawer = "all" | "drawer1" | "drawer2";

const TYPE_STATUS: Record<string, Status> = { success: "ok", warning: "warn", danger: "crit", info: "idle" };
const TYPE_LABEL: Record<string, string> = { success: "Resolved", warning: "Warning", danger: "Critical", info: "Info" };

export const formatAlertTime = (date: Date, now = new Date()) => {
  const minutes = Math.floor((now.getTime() - date.getTime()) / 60000);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);
  if (days > 0) return `${days}d ago`;
  if (hours > 0) return `${hours}h ago`;
  if (minutes > 0) return `${minutes}m ago`;
  return "Just now";
};

export function Notifications() {
  const { c } = useTheme();
  const [drawer, setDrawer] = useState<Drawer>("all");
  const { notifications, markAsRead, markAllAsRead, deleteNotification } = useNotification();
  const list = useMemo(() => (drawer === "all" ? notifications : notifications.filter((n) => n.drawer === drawer)), [drawer, notifications]);
  const unread = list.filter((n) => !n.read).length;

  return (
    <ScrollView style={{ backgroundColor: c.bg }} contentContainerStyle={styles.wrap}>
      <View style={[styles.head, { borderBottomColor: c.wall }]}>
        <View style={styles.headText}>
          <Text accessibilityRole="header" style={styles.title}>
            Alerts
          </Text>
          <Text variant="caption" color="text2" style={styles.sub}>
            {unread > 0 ? `${unread} unread` : "Nothing unread"}
          </Text>
        </View>
        {unread > 0 && <Button kind="quiet" label="Mark all read" onPress={markAllAsRead} />}
      </View>
      <Segmented<Drawer>
        block
        label="Drawer"
        value={drawer}
        onChange={setDrawer}
        options={[
          { value: "all", label: "All" },
          { value: "drawer1", label: "Drawer 1" },
          { value: "drawer2", label: "Drawer 2" },
        ]}
      />
      {list.length === 0 ? (
        <EmptyState icon="notifications-outline" title="No alerts">
          Readings that go out of range show up here.
        </EmptyState>
      ) : (
        <View style={[styles.list, { borderTopColor: c.border }]}>
          {list.map((n) => (
            <View key={n.id} style={[styles.row, { borderBottomColor: c.border }]}>
              <Pressable accessibilityRole="button" onPress={() => markAsRead(n.id)} style={styles.main}>
                <View style={styles.top}>
                  <StatusPill status={TYPE_STATUS[n.type]}>{TYPE_LABEL[n.type]}</StatusPill>
                  {!n.read && <View accessibilityLabel="Unread" style={[styles.unread, { backgroundColor: c.accent }]} />}
                  <Text tabular variant="caption" color="text2" style={styles.time}>
                    {formatAlertTime(n.timestamp)}
                  </Text>
                </View>
                <Text style={[styles.alertTitle, { fontFamily: n.read ? "Archivo-600" : "Archivo-800", color: n.read ? c.text2 : c.text }]}>{n.title}</Text>
                <Text variant="caption" color="text2" style={styles.message}>
                  {n.message}
                </Text>
              </Pressable>
              <Pressable accessibilityRole="button" accessibilityLabel={`Delete ${n.title}`} onPress={() => deleteNotification(n.id)} style={styles.delete}>
                <Icon name="trash-outline" size={20} color="text2" />
              </Pressable>
            </View>
          ))}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 14, paddingTop: 16, paddingHorizontal: 16, paddingBottom: 16 },
  head: { flexDirection: "row", alignItems: "flex-end", justifyContent: "space-between", gap: 8, paddingBottom: 12, borderBottomWidth: 3 },
  headText: { flexShrink: 1 },
  title: { fontFamily: "ArchivoXCond-850", fontSize: 40, lineHeight: 38 },
  sub: { marginTop: 6 },
  list: { borderTopWidth: 1 },
  row: { flexDirection: "row", borderBottomWidth: 1 },
  main: { flex: 1, minWidth: 0, minHeight: 44, gap: 5, paddingVertical: 12, paddingRight: 8 },
  top: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 8 },
  unread: { width: 8, height: 8 },
  time: { fontSize: 12 },
  alertTitle: { fontSize: 15, lineHeight: 20 },
  message: { lineHeight: 18 },
  delete: { width: 44, minHeight: 44, alignItems: "center", justifyContent: "center" },
});
