import AsyncStorage from "@react-native-async-storage/async-storage";
import { storage } from "@/platform/storage";

jest.mock("@react-native-async-storage/async-storage", () =>
  require("@react-native-async-storage/async-storage/jest/async-storage-mock"),
);

test("hydrate then getItem returns persisted value", async () => {
  await AsyncStorage.setItem("bsfly_cache_devices", "[1]");
  await AsyncStorage.setItem("other", "x");
  await storage.hydrate(["bsfly_cache_", "bsfly-theme"]);
  expect(storage.getItem("bsfly_cache_devices")).toBe("[1]");
  expect(storage.getItem("other")).toBeNull();
});

test("setItem and removeItem update memory and AsyncStorage", async () => {
  storage.setItem("bsfly-theme", "dark");
  expect(storage.getItem("bsfly-theme")).toBe("dark");
  await new Promise((r) => setTimeout(r, 0));
  expect(await AsyncStorage.getItem("bsfly-theme")).toBe("dark");
  storage.removeItem("bsfly-theme");
  expect(storage.keys()).not.toContain("bsfly-theme");
});
