import { lifecycleThresholds } from "@/config/thresholds";

import { issuesFor, readingsFor } from "@/features/rack/insights";
import type { Snapshot } from "@/features/rack/useFarmData";

const empty: Snapshot = {
  temperature: null,
  humidity: null,
  leftSubstrate: null,
  centerSubstrate: null,
  rightSubstrate: null,
  ammonia: null,
  updatedAt: null,
};

test("a temperature above the drawer 1 maximum is critical and raises one issue", () => {
  const snapshot = { ...empty, temperature: lifecycleThresholds["Drawer 1"].temperature.max + 2 };

  const temperature = readingsFor("Drawer 1", snapshot).find((r) => r.key === "temperature");

  expect(temperature?.status).toBe("crit");
  expect(issuesFor("Drawer 1", snapshot)).toHaveLength(1);
});

test("an empty snapshot leaves every reading idle", () => {
  expect(readingsFor("Drawer 1", empty).every((r) => r.status === "idle")).toBe(true);
});
