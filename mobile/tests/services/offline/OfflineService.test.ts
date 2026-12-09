import AsyncStorage from "@react-native-async-storage/async-storage";
import NetInfo from "@react-native-community/netinfo";

import { storage } from "@/platform/storage";

import { offlineService } from "@/services/offline/OfflineService";

jest.mock("@react-native-async-storage/async-storage", () =>
  require("@react-native-async-storage/async-storage/jest/async-storage-mock"),
);

type NetState = { isConnected: boolean | null };

jest.mock("@react-native-community/netinfo", () => {
  const listeners: Array<(state: NetState) => void> = [];
  return {
    __esModule: true,
    default: {
      addEventListener: (listener: (state: NetState) => void) => {
        listeners.push(listener);
        return () => undefined;
      },
      fetch: async () => ({ isConnected: false }),
      emit: (state: NetState) => listeners.forEach((listener) => listener(state)),
    },
  };
});

const emitNetwork = (state: NetState) =>
  (NetInfo as unknown as { emit: (state: NetState) => void }).emit(state);

const flush = () => new Promise((resolve) => setTimeout(resolve, 0));
const DAY = 24 * 60 * 60 * 1000;

beforeEach(async () => {
  await AsyncStorage.clear();
  for (const key of storage.keys()) storage.removeItem(key);
});

afterEach(() => {
  jest.restoreAllMocks();
});

test("hydrate loads a persisted cache entry", async () => {
  const seeded = JSON.stringify({ data: [{ _id: "d1" }], timestamp: Date.now() });
  await AsyncStorage.setItem("bsfly_cache_devices", seeded);
  await storage.hydrate(["bsfly_cache_"]);

  expect(storage.getItem("bsfly_cache_devices")).toBe(seeded);
  expect(offlineService.get("devices")).toEqual([{ _id: "d1" }]);
});

test("entries older than 24 hours are dropped on read", () => {
  const now = 1_700_000_000_000;
  const clock = jest.spyOn(Date, "now").mockReturnValue(now);
  offlineService.set("devices", [1]);

  clock.mockReturnValue(now + DAY + 1);

  expect(offlineService.get("devices")).toBeNull();
  expect(storage.keys()).not.toContain("bsfly_cache_devices");
});

test("clear removes only cache keys", () => {
  storage.setItem("bsfly_cache_a", "1");
  storage.setItem("bsfly-theme", "dark");

  offlineService.clear();

  expect(storage.keys()).toEqual(["bsfly-theme"]);
});

test("starts offline when NetInfo reports no connection and notifies subscribers on reconnect", async () => {
  await flush();
  expect(offlineService.getOnlineStatus()).toBe(false);

  const callback = jest.fn();
  const unsubscribe = offlineService.subscribe(callback);
  emitNetwork({ isConnected: true });

  expect(offlineService.getOnlineStatus()).toBe(true);
  expect(callback).toHaveBeenCalledWith(true);
  unsubscribe();
});
