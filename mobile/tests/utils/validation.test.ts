import { validateMacAddress } from "@/utils/validation";

test("a full MAC address is valid", () => {
  expect(validateMacAddress("AA:BB:CC:DD:EE:01").valid).toBe(true);
});

test("a partial MAC address is invalid", () => {
  expect(validateMacAddress("AABB").valid).toBe(false);
});
