import { fireEvent, screen, waitFor } from "@testing-library/react-native";
import { renderUI } from "../test-utils";
import { api } from "@/utils/api";
import Devices from "@/app/(app)/devices";

const mockAuth = { userId: "u1", getToken: async () => "t", isLoaded: true };
jest.mock("@/auth", () => ({ useAuth: () => mockAuth }));
jest.mock("@/context/DeviceContext", () => ({ useDevice: () => ({ refreshDevices: async () => undefined }) }));
jest.mock("@/platform/clipboard", () => ({ copyText: jest.fn(async () => undefined) }));

const mine = { _id: "d1", name: "Rack A", macAddress: "AA:BB:CC:DD:EE:FF", ownerId: "u1", status: "online", joinCode: "ABCD1234", members: [{ userId: "u1", role: "owner", joinedAt: "" }] };
const theirs = { ...mine, _id: "d2", name: "Rack B", ownerId: "u9", status: "offline", members: [] };

beforeEach(() => jest.restoreAllMocks());

test("no devices yet", async () => {
  jest.spyOn(api, "get").mockResolvedValue({ data: [] });
  await renderUI(<Devices />);
  expect(await screen.findByText("No devices yet")).toBeTruthy();
});

test("server error offers a retry", async () => {
  const get = jest.spyOn(api, "get").mockRejectedValue(new Error("down"));
  await renderUI(<Devices />);
  await fireEvent.press(await screen.findByRole("button", { name: "Try again" }));
  await waitFor(() => expect(get).toHaveBeenCalledTimes(2));
});

test("owner sees the join code; a member sees leave", async () => {
  jest.spyOn(api, "get").mockResolvedValue({ data: [mine, theirs] });
  await renderUI(<Devices />);
  expect(await screen.findByText("ABCD1234")).toBeTruthy();
  await fireEvent.press(screen.getByRole("button", { name: "Rack B, offline, member" }));
  expect(screen.queryByText("ABCD1234")).toBeNull();
  expect(screen.getAllByText("Leave device").length).toBeGreaterThan(0);
});

test("invalid MAC is flagged and not sent", async () => {
  jest.spyOn(api, "get").mockResolvedValue({ data: [] });
  const post = jest.spyOn(api, "post");
  await renderUI(<Devices />);
  await fireEvent.changeText(screen.getByLabelText("Device name"), "Farm");
  await fireEvent.changeText(screen.getByLabelText("MAC address"), "AABB");
  expect(await screen.findByRole("alert")).toBeTruthy();
  await fireEvent.press(screen.getByRole("button", { name: "Register device" }));
  expect(post).not.toHaveBeenCalled();
});

test("registering shows the new API key once", async () => {
  jest.spyOn(api, "get").mockResolvedValue({ data: [] });
  const post = jest.spyOn(api, "post").mockResolvedValue({ data: { apiKey: "key-123" } });
  await renderUI(<Devices />);
  await fireEvent.changeText(screen.getByLabelText("Device name"), "Farm");
  await fireEvent.changeText(screen.getByLabelText("MAC address"), "aabbccddeeff");
  await fireEvent.press(screen.getByRole("button", { name: "Register device" }));
  await waitFor(() => expect(post).toHaveBeenCalledWith("/api/devices/register", { macAddress: "AA:BB:CC:DD:EE:FF", name: "Farm" }, expect.anything()));
  expect(await screen.findByText("key-123")).toBeTruthy();
});

test("deleting asks first, then deletes", async () => {
  jest.spyOn(api, "get").mockResolvedValue({ data: [mine] });
  const del = jest.spyOn(api, "delete").mockResolvedValue({ data: {} });
  await renderUI(<Devices />);
  await fireEvent.press(await screen.findByRole("button", { name: "Delete device" }));
  expect(del).not.toHaveBeenCalled();
  await fireEvent.press(await screen.findByRole("button", { name: "Delete" }));
  await waitFor(() => expect(del).toHaveBeenCalledWith("/api/devices/d1/leave", expect.anything()));
});
