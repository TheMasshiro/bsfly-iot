import * as Notifications from "expo-notifications";
import { act, renderHook } from "@testing-library/react-native";

import { useLocalAlerts } from "@/hooks/useLocalAlerts";
import { NotificationProvider, useNotification } from "@/context/NotificationContext";

import { initNotificationChannels, notificationService } from "@/services/notifications";

let mockNative = true;
let mockAndroid = true;

jest.mock("@/platform/notifications", () => ({
  get localNotifications() {
    return { native: mockNative, android: mockAndroid };
  },
}));

jest.mock("expo-notifications", () => ({
  AndroidImportance: { MAX: 5, DEFAULT: 3, LOW: 2 },
  AndroidNotificationVisibility: { PUBLIC: 1, PRIVATE: 0, SECRET: -1 },
  SchedulableTriggerInputTypes: { DATE: "date", TIME_INTERVAL: "timeInterval" },
  requestPermissionsAsync: jest.fn(async () => ({ status: "granted" })),
  setNotificationChannelAsync: jest.fn(async () => null),
  scheduleNotificationAsync: jest.fn(async () => "id-1"),
  cancelScheduledNotificationAsync: jest.fn(async () => undefined),
  cancelAllScheduledNotificationsAsync: jest.fn(async () => undefined),
}));

const notifications = jest.mocked(Notifications);

beforeEach(() => {
  jest.clearAllMocks();
  mockNative = true;
  mockAndroid = true;
});

describe("initNotificationChannels", () => {
  test("creates the three Android channels", async () => {
    await initNotificationChannels();

    const ids = notifications.setNotificationChannelAsync.mock.calls.map(([id]) => id);
    expect(ids).toEqual(["alerts_critical", "alerts_general", "updates_data"]);
    expect(notifications.setNotificationChannelAsync).toHaveBeenNthCalledWith(
      1,
      "alerts_critical",
      expect.objectContaining({ name: "Critical Alerts", importance: 5 }),
    );
  });

  test("does nothing outside Android", async () => {
    mockAndroid = false;

    await initNotificationChannels();

    expect(notifications.setNotificationChannelAsync).not.toHaveBeenCalled();
  });
});

describe("useLocalAlerts", () => {
  test("danger is scheduled on the critical channel and asks permission once", async () => {
    const { result } = await renderHook(() => useLocalAlerts());

    await act(async () => {
      await result.current.notify("danger", "Overheat", "Drawer 1 is above range");
      await result.current.notify("danger", "Overheat again", "Drawer 1 is above range");
    });

    expect(notifications.requestPermissionsAsync).toHaveBeenCalledTimes(1);
    expect(notifications.scheduleNotificationAsync).toHaveBeenCalledWith(
      expect.objectContaining({
        content: expect.objectContaining({ title: "Overheat", body: "Drawer 1 is above range" }),
        trigger: expect.objectContaining({ channelId: "alerts_critical" }),
      }),
    );
  });

  test("other types are scheduled on the general channel", async () => {
    const { result } = await renderHook(() => useLocalAlerts());

    await act(async () => {
      await result.current.notify("warning", "Near edge", "Humidity close to limit");
    });

    expect(notifications.scheduleNotificationAsync).toHaveBeenLastCalledWith(
      expect.objectContaining({ trigger: expect.objectContaining({ channelId: "alerts_general" }) }),
    );
  });

  test("on web nothing is scheduled but the in-app list still receives the notification", async () => {
    mockNative = false;
    const { result } = await renderHook(
      () => ({ alerts: useLocalAlerts(), list: useNotification() }),
      { wrapper: NotificationProvider },
    );

    await act(async () => {
      await result.current.alerts.notify("danger", "Overheat", "Drawer 1 is above range");
      result.current.list.addNotification({ type: "danger", title: "Overheat", message: "Drawer 1 is above range", drawer: "drawer1" });
    });

    expect(notifications.requestPermissionsAsync).not.toHaveBeenCalled();
    expect(notifications.scheduleNotificationAsync).not.toHaveBeenCalled();
    expect(result.current.list.notifications).toHaveLength(1);
    expect(result.current.list.notifications[0]).toEqual(expect.objectContaining({ type: "danger", title: "Overheat" }));
  });
});

describe("notificationService", () => {
  test("cancelById cancels the scheduled notification", async () => {
    await notificationService.cancelById("id-1");

    expect(notifications.cancelScheduledNotificationAsync).toHaveBeenCalledWith("id-1");
  });

  test("cancelAll cancels every scheduled notification", async () => {
    await notificationService.cancelAll();

    expect(notifications.cancelAllScheduledNotificationsAsync).toHaveBeenCalled();
  });
});
