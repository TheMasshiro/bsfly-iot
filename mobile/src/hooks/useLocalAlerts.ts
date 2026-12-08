import { useCallback } from "react";

import type { Notification } from "@/context/NotificationContext";
import { CHANNEL_CRITICAL, CHANNEL_GENERAL, notificationService } from "@/services/notifications";

type LocalAlertNotifier = (type: Notification["type"], title: string, body: string) => Promise<void>;

export const useLocalAlerts = () => {
  const notify = useCallback<LocalAlertNotifier>(async (type, title, body) => {
    await notificationService.scheduleImmediate(title, body, type === "danger" ? CHANNEL_CRITICAL : CHANNEL_GENERAL);
  }, []);
  return { notify };
};
