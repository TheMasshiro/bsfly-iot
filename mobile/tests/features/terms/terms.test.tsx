import { act, renderHook } from "@testing-library/react-native";
import { STORAGE_KEYS } from "@/config/storage";
import { storage } from "@/platform/storage";
import { TERMS_VERSION, readAcceptance, useTermsAcceptance } from "@/features/terms/terms";

beforeEach(() => storage.removeItem(STORAGE_KEYS.TERMS));

test("nothing stored means not accepted and not outdated", async () => {
  const { result } = await renderHook(() => useTermsAcceptance());
  expect(result.current.accepted).toBe(false);
  expect(result.current.outdated).toBe(false);
});

test("accept stores the current version and survives a remount", async () => {
  const first = await renderHook(() => useTermsAcceptance());
  await act(async () => {
    first.result.current.accept();
  });
  expect(first.result.current.accepted).toBe(true);
  expect(readAcceptance()?.version).toBe(TERMS_VERSION);
  await first.unmount();
  const again = await renderHook(() => useTermsAcceptance());
  expect(again.result.current.accepted).toBe(true);
  expect(again.result.current.acceptedAt).toEqual(expect.any(Number));
});

test("an older version asks again", async () => {
  storage.setItem(STORAGE_KEYS.TERMS, JSON.stringify({ version: "2025-01-01", at: 1 }));
  const { result } = await renderHook(() => useTermsAcceptance());
  expect(result.current.accepted).toBe(false);
  expect(result.current.outdated).toBe(true);
});

test("garbage in storage is ignored", () => {
  storage.setItem(STORAGE_KEYS.TERMS, "{nope");
  expect(readAcceptance()).toBeNull();
  storage.setItem(STORAGE_KEYS.TERMS, JSON.stringify({ version: 3 }));
  expect(readAcceptance()).toBeNull();
});
