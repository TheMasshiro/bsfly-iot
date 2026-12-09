import { fireEvent, screen } from "@testing-library/react-native";
import { renderUI } from "../../test-utils";
import { RackSection, type RackSectionProps } from "@/features/rack/RackSection";

const now = Date.now();
const readings: RackSectionProps["readings"] = {
  "Drawer 1": { temperature: 29.4, humidity: 64.2, leftSubstrate: 68, centerSubstrate: 64, rightSubstrate: 71, ammonia: 31.2, updatedAt: now },
  "Drawer 2": { temperature: null, humidity: null, leftSubstrate: null, centerSubstrate: null, rightSubstrate: null, ammonia: null, updatedAt: null },
};

const base = (over: Partial<RackSectionProps> = {}): RackSectionProps => ({
  readings,
  controls: { "Drawer 1": { Fan: true }, "Drawer 2": {} },
  canControl: true,
  lockReason: null,
  busy: null,
  stale: false,
  light: { on: false, label: "Set a timer", onOpen: jest.fn() },
  onToggle: jest.fn(),
  ...over,
});

test("draws both drawers with their readings", async () => {
  await renderUI(<RackSection {...base()} />);
  expect(screen.getByText("Drawer 1")).toBeTruthy();
  expect(screen.getByText("Drawer 2")).toBeTruthy();
  expect(screen.getByText("29.4")).toBeTruthy();
  expect(screen.getByText("No readings yet")).toBeTruthy();
  expect(screen.getByText("Substrate · no moisture probes in this drawer")).toBeTruthy();
});

test("an out of range reading says which way", async () => {
  await renderUI(<RackSection {...base()} />);
  expect(screen.getByText("Above 25")).toBeTruthy();
});

test("pressing a switch toggles that drawer's control", async () => {
  const props = base();
  await renderUI(<RackSection {...props} />);
  fireEvent.press(screen.getAllByRole("switch", { name: "Fan" })[0]);
  expect(props.onToggle).toHaveBeenCalledWith("Drawer 1", "Fan");
});

test("locked switches show why and ignore presses", async () => {
  const props = base({ canControl: false, lockReason: "The device is offline. Switches are locked." });
  await renderUI(<RackSection {...props} />);
  expect(screen.getAllByText("The device is offline. Switches are locked.")).toHaveLength(2);
  fireEvent.press(screen.getAllByRole("switch", { name: "Fan" })[0]);
  expect(props.onToggle).not.toHaveBeenCalled();
});

test("unknown relay state shows a dash, busy shows progress", async () => {
  await renderUI(<RackSection {...base({ busy: "Fan", controls: { "Drawer 1": {}, "Drawer 2": {} } })} />);
  expect(screen.getAllByText("…").length).toBeGreaterThan(0);
  expect(screen.getAllByText("—").length).toBeGreaterThan(0);
});

test("the light row opens the light page", async () => {
  const props = base({ light: { on: true, label: "2 h 5 min left", onOpen: jest.fn() } });
  await renderUI(<RackSection {...props} />);
  fireEvent.press(screen.getByRole("button", { name: "Light on, 2 h 5 min left" }));
  expect(props.light.onOpen).toHaveBeenCalled();
});
