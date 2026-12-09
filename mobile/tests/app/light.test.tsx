import { act, fireEvent, screen, waitFor } from "@testing-library/react-native";
import { renderUI } from "../test-utils";
import { actuatorService } from "@/services/socket/socket";
import Light, { formatLeft } from "@/app/(app)/light";

let mockDevice: Record<string, unknown>;
jest.mock("expo-router", () => ({ useFocusEffect: () => undefined }));
jest.mock("@/context/DeviceContext", () => ({ useDevice: () => mockDevice }));

const online = { _id: "d1", name: "Rack A", status: "online" };

beforeEach(() => {
  jest.restoreAllMocks();
  jest.spyOn(actuatorService, "on").mockImplementation(() => undefined);
  jest.spyOn(actuatorService, "off").mockImplementation(() => undefined);
  mockDevice = { currentDevice: online, refreshDevices: jest.fn(async () => undefined) };
});

test("formatLeft shows hours and minutes", () => {
  expect(formatLeft(0)).toBe("0:00");
  expect(formatLeft(2 * 3600e3 + 5 * 60e3 + 30e3)).toBe("2:05");
});

test("a running timer shows time left and can be switched off", async () => {
  jest.spyOn(actuatorService, "getState").mockResolvedValue({ time: 7200, startTime: Date.now() });
  const emit = jest.spyOn(actuatorService, "emit").mockResolvedValue(undefined as never);
  await renderUI(<Light />);
  expect(await screen.findByText(/^Hours and minutes left/)).toBeTruthy();
  expect(screen.getByText(/^[12]:[0-5][0-9]$/)).toBeTruthy();
  fireEvent.press(screen.getByRole("button", { name: "Off now" }));
  await waitFor(() => expect(emit).toHaveBeenCalledWith("d1:light", expect.objectContaining({ time: 0 })));
  expect(await screen.findByText("Light set to Off")).toBeTruthy();
});

test("off by default, switching on sends ten hours", async () => {
  jest.spyOn(actuatorService, "getState").mockResolvedValue(null);
  const emit = jest.spyOn(actuatorService, "emit").mockResolvedValue(undefined as never);
  await renderUI(<Light />);
  expect(screen.getByText("Nothing is scheduled.")).toBeTruthy();
  fireEvent.press(screen.getByRole("button", { name: "On for 10 h" }));
  await waitFor(() => expect(emit).toHaveBeenCalledWith("d1:light", expect.objectContaining({ time: 36000 })));
});

test("an offline device refuses changes and says why", async () => {
  mockDevice = { currentDevice: { ...online, status: "offline" }, refreshDevices: jest.fn() };
  jest.spyOn(actuatorService, "getState").mockResolvedValue(null);
  const emit = jest.spyOn(actuatorService, "emit");
  await renderUI(<Light />);
  expect(screen.getByText("The device is offline. Changes won't reach the light until it's back.")).toBeTruthy();
  fireEvent.press(screen.getByRole("button", { name: "On for 10 h" }));
  expect(await screen.findByText("Device is offline")).toBeTruthy();
  expect(emit).not.toHaveBeenCalled();
});

test("no device: the note and the toast point to Devices", async () => {
  mockDevice = { currentDevice: null, refreshDevices: jest.fn() };
  await renderUI(<Light />);
  expect(screen.getByText("No device selected. Add one in Devices.")).toBeTruthy();
  await act(async () => fireEvent.press(screen.getByRole("button", { name: "On for 10 h" })));
  expect(screen.getByText("No device selected. Go to Devices to add a device.")).toBeTruthy();
});

test("a failed switch shows an error and rereads the state", async () => {
  const get = jest.spyOn(actuatorService, "getState").mockResolvedValue(null);
  jest.spyOn(actuatorService, "emit").mockRejectedValue(new Error("x"));
  await renderUI(<Light />);
  fireEvent.press(screen.getByRole("button", { name: "On for 10 h" }));
  expect(await screen.findByText("Failed to update light state")).toBeTruthy();
  expect(get.mock.calls.length).toBeGreaterThanOrEqual(2);
});
