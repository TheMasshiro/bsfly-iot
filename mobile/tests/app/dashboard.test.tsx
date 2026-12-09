import { fireEvent, screen, waitFor } from "@testing-library/react-native";
import { renderUI } from "../test-utils";
import Dashboard from "@/app/(app)/dashboard";

const mockNavigate = jest.fn();
const mockToggle = jest.fn(async () => true);
let mockDevice: Record<string, unknown>;
const mockNow = Date.now();
const mockFull = { temperature: 29, humidity: 65, leftSubstrate: 68, centerSubstrate: 66, rightSubstrate: 70, ammonia: 10, updatedAt: mockNow };

jest.mock("expo-router", () => ({ useRouter: () => ({ navigate: mockNavigate }) }));
jest.mock("@/context/DeviceContext", () => ({ useDevice: () => mockDevice }));
jest.mock("@/hooks/useOnlineStatus", () => ({ useOnlineStatus: () => true }));
jest.mock("@/features/rack/useReadingAlerts", () => ({ useReadingAlerts: () => undefined }));
jest.mock("@/features/rack/useFarmData", () => ({
  ...jest.requireActual("@/features/rack/useFarmData"),
  useDrawerReadings: () => ({ readings: { "Drawer 1": mockFull, "Drawer 2": { ...mockFull, leftSubstrate: null, centerSubstrate: null, rightSubstrate: null, ammonia: null } }, loading: false, refresh: async () => undefined }),
  useActuators: () => ({ states: { "Drawer 1": { Fan: false }, "Drawer 2": {} }, lightSeconds: 7500, toggle: mockToggle }),
}));

const device = (over: Record<string, unknown> = {}) => ({
  devices: [],
  currentDevice: { _id: "d1", name: "Rack A", status: "online", controlMode: "manual", lastSeen: new Date(mockNow).toISOString() },
  setCurrentDevice: jest.fn(),
  getToken: async () => "t",
  refreshDevices: jest.fn(async () => undefined),
  loading: false,
  failed: false,
  ...over,
});

beforeEach(() => jest.clearAllMocks());

test("server unreachable with no device shows a retry", async () => {
  mockDevice = device({ currentDevice: null, failed: true });
  await renderUI(<Dashboard />);
  expect(screen.getByText("Can't reach the server")).toBeTruthy();
  fireEvent.press(screen.getByRole("button", { name: "Try again" }));
  expect(mockDevice.refreshDevices).toHaveBeenCalled();
});

test("no device yet points to devices", async () => {
  mockDevice = device({ currentDevice: null });
  await renderUI(<Dashboard />);
  fireEvent.press(screen.getByRole("button", { name: "Add a device" }));
  expect(mockNavigate).toHaveBeenCalledWith("/devices");
});

test("in range, manual: headline, light timer and a working switch", async () => {
  mockDevice = device();
  await renderUI(<Dashboard />);
  expect(screen.getByText("All readings in range")).toBeTruthy();
  expect(screen.getByText("2 h 5 min left")).toBeTruthy();
  fireEvent.press(screen.getAllByRole("switch", { name: "Fan" })[0]);
  await waitFor(() => expect(mockToggle).toHaveBeenCalledWith("Drawer 1", "Fan"));
  expect(await screen.findByText("Drawer 1 fan on")).toBeTruthy();
});

test("automatic mode locks the switches", async () => {
  mockDevice = device({ currentDevice: { _id: "d1", name: "Rack A", status: "online", controlMode: "auto" } });
  await renderUI(<Dashboard />);
  expect(screen.getAllByText("Automatic is switching these. Choose Manual to take over.")).toHaveLength(2);
});

test("offline device shows last seen and locks", async () => {
  mockDevice = device({ currentDevice: { _id: "d1", name: "Rack A", status: "offline", controlMode: "manual", lastSeen: new Date(mockNow - 3 * 3600e3).toISOString() } });
  await renderUI(<Dashboard />);
  expect(screen.getByText(/^Rack A is offline · last seen/)).toBeTruthy();
  expect(screen.getAllByText("The device is offline. Switches are locked.")).toHaveLength(2);
  expect(screen.getAllByText(/^Last reading/)).toHaveLength(2);
});
