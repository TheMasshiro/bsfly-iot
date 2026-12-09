import { fireEvent, screen, waitFor } from "@testing-library/react-native";
import { renderUI } from "../test-utils";
import { api } from "@/utils/api";
import { saveFile } from "@/platform/saveFile";
import Backup, { basicAuth } from "@/app/(app)/data/backup";

const mockNavigate = jest.fn();
let mockDevice: Record<string, unknown>;
jest.mock("expo-router", () => ({ useRouter: () => ({ navigate: mockNavigate }) }));
jest.mock("@/context/DeviceContext", () => ({ useDevice: () => mockDevice }));
jest.mock("@/platform/saveFile", () => ({ saveFile: jest.fn(async () => undefined) }));

const device = { _id: "d1", name: "Rack A", macAddress: "AA:BB:CC:DD:EE:FF", status: "online", ipAddress: "192.168.1.9" };
const day = [{ drawerId: "Drawer 1", date: "2026-12-08", readings: [{ timestamp: "2026-12-08T08:00:00Z", temperature: 29 }] }];

beforeEach(() => {
  jest.clearAllMocks();
  jest.restoreAllMocks();
  mockDevice = { currentDevice: device, getToken: async () => "t" };
});

test("basicAuth encodes utf-8 credentials", () => {
  expect(basicAuth({ username: "admin", password: "pä" })).toBe("Basic " + Buffer.from("admin:pä", "utf8").toString("base64"));
});

test("no device: exports are disabled and it points to Devices", async () => {
  mockDevice = { currentDevice: null, getToken: async () => "t" };
  await renderUI(<Backup />);
  expect(screen.getByText("Please select a device in Devices to export data.")).toBeTruthy();
  expect(screen.getByRole("button", { name: "Export CSV" })).toBeDisabled();
  await fireEvent.press(screen.getByRole("button", { name: "Choose a device" }));
  expect(mockNavigate).toHaveBeenCalledWith("/devices");
});

test("CSV export saves a file named after the device", async () => {
  jest.spyOn(api, "get").mockResolvedValue({ data: day });
  await renderUI(<Backup />);
  await fireEvent.press(screen.getByRole("button", { name: "Export CSV" }));
  await waitFor(() => expect(saveFile).toHaveBeenCalledWith(expect.stringContaining("Drawer 1"), expect.stringMatching(/^Rack_A_backup_\d{4}-\d{2}-\d{2}\.csv$/), "text/csv"));
  expect(await screen.findByText("Backup exported as CSV")).toBeTruthy();
});

test("empty history says so and saves nothing", async () => {
  jest.spyOn(api, "get").mockResolvedValue({ data: [] });
  await renderUI(<Backup />);
  await fireEvent.press(screen.getByRole("button", { name: "PDF report" }));
  expect(await screen.findByText("No sensor data found for the selected range")).toBeTruthy();
  expect(saveFile).not.toHaveBeenCalled();
});

test("the range slider widens the request", async () => {
  const get = jest.spyOn(api, "get").mockResolvedValue({ data: day });
  await renderUI(<Backup />);
  for (let i = 0; i < 7; i++) await fireEvent(screen.getByRole("adjustable", { name: "Days to export" }), "accessibilityAction", { nativeEvent: { actionName: "increment" } });
  expect(screen.getAllByText(/^last 7 days$/i).length).toBeGreaterThan(0);
  await fireEvent.press(screen.getByRole("button", { name: "PDF report" }));
  await waitFor(() => expect(saveFile).toHaveBeenCalledWith(expect.any(String), expect.stringMatching(/_report_.*\.pdf$/), "application/pdf", "base64"));
  const url = get.mock.calls[0][0] as string;
  const [, from, to] = url.match(/from=([\d-]+)&to=([\d-]+)/) ?? [];
  expect((new Date(to).getTime() - new Date(from).getTime()) / 86400000).toBe(7);
});

test("a failed export shows the error", async () => {
  jest.spyOn(api, "get").mockRejectedValue(new Error("Server down"));
  await renderUI(<Backup />);
  await fireEvent.press(screen.getByRole("button", { name: "Raw PDF" }));
  expect(await screen.findByText("Server down")).toBeTruthy();
});

test("SD tools stay locked until the card is checked", async () => {
  const fetchMock = jest.fn(async () => ({ ok: true, status: 200, json: async () => ({ storedCount: 3, sdAvailable: true }) }));
  global.fetch = fetchMock as unknown as typeof fetch;
  await renderUI(<Backup />);
  expect(screen.getByRole("button", { name: "Sync to cloud" })).toBeDisabled();
  await fireEvent.press(screen.getByRole("button", { name: "Check SD card" }));
  expect(await screen.findByText(/^3 stored readings$/i)).toBeTruthy();
  expect(fetchMock).toHaveBeenCalledWith("http://192.168.1.9/status");
  expect(screen.getByRole("button", { name: "Sync to cloud" })).toBeEnabled();
});
