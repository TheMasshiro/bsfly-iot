import { act, render } from "@testing-library/react-native";
import { AppState } from "react-native";
import { actuatorService } from "@/services/socket/socket";
import { LiveSync } from "@/components/shell/LiveSync";

const mockRefreshDevices = jest.fn(async () => undefined);
jest.mock("@/context/DeviceContext", () => ({ useDevice: () => ({ refreshDevices: mockRefreshDevices }) }));

test("returning to the foreground resumes live data once", async () => {
  jest.spyOn(actuatorService, "connect").mockImplementation(() => undefined);
  const resume = jest.spyOn(actuatorService, "resume").mockImplementation(() => undefined);
  const listeners: ((s: string) => void)[] = [];
  jest.spyOn(AppState, "addEventListener").mockImplementation((type, cb) => {
    if (type === "change") listeners.push(cb as (s: string) => void);
    return { remove: () => undefined } as ReturnType<typeof AppState.addEventListener>;
  });
  await render(<LiveSync />);
  await act(async () => listeners.forEach((l) => l("active")));
  expect(resume).toHaveBeenCalledTimes(1);
});

test("refreshes devices every 60 seconds", async () => {
  jest.useFakeTimers();
  jest.spyOn(actuatorService, "connect").mockImplementation(() => undefined);
  await render(<LiveSync />);
  mockRefreshDevices.mockClear();
  await act(async () => {
    jest.advanceTimersByTime(120000);
  });
  expect(mockRefreshDevices).toHaveBeenCalledTimes(2);
  jest.useRealTimers();
});

test("refreshes devices once a device goes quiet for 20 seconds", async () => {
  jest.useFakeTimers();
  jest.spyOn(actuatorService, "connect").mockImplementation(() => undefined);
  let activity: ((d: { deviceId: string; lastSeen: string }) => void) | undefined;
  jest.spyOn(actuatorService, "onDeviceActivity").mockImplementation((cb) => {
    activity = cb;
  });
  await render(<LiveSync />);
  mockRefreshDevices.mockClear();
  await act(async () => {
    activity?.({ deviceId: "d1", lastSeen: "" });
    jest.advanceTimersByTime(19000);
  });
  expect(mockRefreshDevices).not.toHaveBeenCalled();
  await act(async () => {
    jest.advanceTimersByTime(1000);
  });
  expect(mockRefreshDevices).toHaveBeenCalledTimes(1);
  jest.useRealTimers();
});
