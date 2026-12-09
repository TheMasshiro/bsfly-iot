import { fireEvent, screen } from "@testing-library/react-native";
import { renderUI } from "../test-utils";
import { api } from "@/utils/api";
import { actuatorService } from "@/services/socket/socket";
import { offlineService } from "@/services/offline/OfflineService";
import { LifeCycleProvider } from "@/context/LifeCycleContext";
import Analytics, { normalizeSensorValues } from "@/app/(app)/analytics";

let mockDevice: Record<string, unknown>;
let mockOnline = true;
jest.mock("@/context/DeviceContext", () => ({ useDevice: () => mockDevice }));
jest.mock("@/hooks/useOnlineStatus", () => ({ useOnlineStatus: () => mockOnline }));

const hour = (h: number) => new Date(2026, 11, 8, h).toISOString();

beforeEach(() => {
  jest.restoreAllMocks();
  offlineService.clear();
  mockOnline = true;
  jest.spyOn(actuatorService, "onSensor").mockImplementation(() => undefined);
  jest.spyOn(actuatorService, "offSensor").mockImplementation(() => undefined);
  mockDevice = { currentDevice: { _id: "d1", name: "Rack A", status: "online" }, refreshDevices: jest.fn(async () => undefined), getToken: async () => "t" };
});

const page = () => renderUI(<LifeCycleProvider><Analytics /></LifeCycleProvider>);

test("normalizeSensorValues averages the substrate probes when moisture is missing", () => {
  expect(normalizeSensorValues({ leftSoil: 60, centerSubstrate: 70, rightSubstrate: null }).moisture).toBe(65);
  expect(normalizeSensorValues(null).temperature).toBeNull();
});

test("lists the drawer's readings and charts the selected one", async () => {
  jest.spyOn(api, "get").mockImplementation(async (url: string) =>
    url.includes("/hourly")
      ? { data: [{ hour: hour(8), temperature: 28.2 }, { hour: hour(9), temperature: 33.4 }] }
      : { data: { temperature: 33.4, humidity: 64, leftSubstrate: 66, centerSubstrate: 70, rightSubstrate: 72 } },
  );
  await page();
  expect(await screen.findByRole("button", { name: "Temperature 33.4 °C, Too high" })).toBeTruthy();
  expect(screen.getByText("Substrate moisture")).toBeTruthy();
  expect(await screen.findByText("Latest hour")).toBeTruthy();
  expect(screen.getByText("Upper limit")).toBeTruthy();
  fireEvent.press(screen.getByRole("button", { name: /^Middle 70 %/ }));
  expect(await screen.findByText("Center substrate")).toBeTruthy();
});

test("drawer 2 has no substrate rows", async () => {
  jest.spyOn(api, "get").mockResolvedValue({ data: [] });
  await page();
  fireEvent.press(screen.getByRole("tab", { name: "Drawer 2" }));
  expect(await screen.findByText("Drawer 2 · hourly readings")).toBeTruthy();
  expect(screen.queryByText("Substrate moisture")).toBeNull();
});

test("a failed load says so and shows the empty chart", async () => {
  jest.spyOn(api, "get").mockRejectedValue(new Error("down"));
  await page();
  expect(await screen.findByText("Failed to load sensor data")).toBeTruthy();
  expect(await screen.findByText("No readings yet for this drawer.")).toBeTruthy();
});

test("offline with nothing cached shows dashes, not zeros", async () => {
  mockOnline = false;
  const get = jest.spyOn(api, "get");
  await page();
  expect(await screen.findByText("No readings yet for this drawer.")).toBeTruthy();
  expect(screen.getAllByText("—").length).toBeGreaterThan(0);
  expect(get).not.toHaveBeenCalled();
});
