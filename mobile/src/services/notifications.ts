import * as Notifications from "expo-notifications";
import { AndroidImportance, AndroidNotificationVisibility } from "expo-notifications";

import { localNotifications } from "@/platform/notifications";

export const CHANNEL_CRITICAL = "alerts_critical";
export const CHANNEL_GENERAL = "alerts_general";
export const CHANNEL_DATA = "updates_data";

export const initNotificationChannels = async (): Promise<void> => {
  if (!localNotifications.android) return;
  try {
    await Notifications.setNotificationChannelAsync(CHANNEL_CRITICAL, {
      name: "Critical Alerts",
      description: "Urgent parameter violations and system errors",
      importance: AndroidImportance.MAX,
      lockscreenVisibility: AndroidNotificationVisibility.PUBLIC,
      sound: "default",
      enableVibrate: true,
      lightColor: "#FF0000",
    });
    await Notifications.setNotificationChannelAsync(CHANNEL_GENERAL, {
      name: "General Alerts",
      description: "Parameter warnings and informational messages",
      importance: AndroidImportance.DEFAULT,
      lockscreenVisibility: AndroidNotificationVisibility.PRIVATE,
      sound: "default",
      enableVibrate: false,
      lightColor: "#FFA500",
    });
    await Notifications.setNotificationChannelAsync(CHANNEL_DATA, {
      name: "Data Updates",
      description: "Hourly data sync and routine updates",
      importance: AndroidImportance.LOW,
      lockscreenVisibility: AndroidNotificationVisibility.PRIVATE,
      enableVibrate: false,
    });
  } catch (error) {
    console.error("Failed to initialize notification channels:", error);
  }
};

let ready: Promise<boolean> | null = null;

const permitted = (): Promise<boolean> => {
  ready ??= (async () => {
    await initNotificationChannels();
    try {
      const { status } = await Notifications.requestPermissionsAsync();
      return status === "granted";
    } catch {
      return false;
    }
  })();
  return ready;
};

const scheduleWith = async (
  title: string,
  body: string,
  trigger: Notifications.NotificationTriggerInput,
): Promise<string | null> => {
  if (!localNotifications.native) return null;
  try {
    if (!(await permitted())) return null;
    return await Notifications.scheduleNotificationAsync({ content: { title, body }, trigger });
  } catch {
    return null;
  }
};

export const notificationService = {
  scheduleImmediate(title: string, body: string, channelId: string = CHANNEL_GENERAL): Promise<string | null> {
    return scheduleWith(title, body, { channelId });
  },
  scheduleDelayed(title: string, body: string, delayMs: number, channelId: string = CHANNEL_GENERAL): Promise<string | null> {
    return scheduleWith(title, body, {
      type: Notifications.SchedulableTriggerInputTypes.DATE,
      date: new Date(Date.now() + delayMs),
      channelId,
    });
  },
  async cancelById(id: string): Promise<void> {
    try {
      await Notifications.cancelScheduledNotificationAsync(id);
    } catch {
    }
  },
  async cancelAll(): Promise<void> {
    try {
      await Notifications.cancelAllScheduledNotificationsAsync();
    } catch {
    }
  },
};
