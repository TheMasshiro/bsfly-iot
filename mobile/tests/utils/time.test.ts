import { formatUptime } from "@/utils/time";

test("uptime under a day formats as hours and minutes", () => {
  expect(formatUptime(3661)).toBe("1h 1m");
});
