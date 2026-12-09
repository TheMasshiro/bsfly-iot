import { Buffer } from "buffer";
import { EventEmitter } from "events";

import mqtt from "mqtt";

import { api } from "@/utils/api";

import { actuatorService } from "@/services/socket/socket";

jest.mock("mqtt", () => ({ __esModule: true, default: { connect: jest.fn() } }));

type FakeClient = EventEmitter & { connected: boolean; subscribe: jest.Mock; end: jest.Mock };

const connectMock = mqtt.connect as unknown as jest.Mock;
let clients: FakeClient[];
let token: string;
let restAuthorization: string[];

const flush = () => new Promise((resolve) => setTimeout(resolve, 0));
const open = (client: FakeClient) => {
  client.connected = true;
  client.emit("connect");
};
const drop = (client: FakeClient) => {
  client.connected = false;
  client.emit("close");
};

beforeEach(() => {
  clients = [];
  token = "t1";
  restAuthorization = [];
  connectMock.mockReset();
  connectMock.mockImplementation(() => {
    const client = Object.assign(new EventEmitter(), {
      connected: false,
      subscribe: jest.fn(),
      end: jest.fn(),
    }) as FakeClient;
    clients.push(client);
    return client;
  });
  actuatorService.setTokenGetter(async () => token);
  api.defaults.adapter = (async (config: any) => {
    restAuthorization.push(String(config.headers?.Authorization));
    return { data: [{ _id: "d1", macAddress: "aa:bb:cc:dd:ee:01" }], status: 200, statusText: "OK", headers: {}, config };
  }) as never;
});

afterEach(() => {
  actuatorService.disconnect();
  actuatorService.offSensor("d1", () => undefined);
});

test("resume reconnects and subscribes each topic once, and each message reaches the sensor callback once", async () => {
  actuatorService.connect();
  await flush();
  open(clients[0]);
  const callback = jest.fn();
  actuatorService.onSensor("d1", callback);
  await flush();
  drop(clients[0]);

  actuatorService.resume();
  await flush();
  expect(clients).toHaveLength(2);
  open(clients[1]);

  expect(clients[1].subscribe.mock.calls.map(([topic]) => topic)).toEqual([
    "devices/+/sensors",
    "devices/+/actuators/mode/+",
    "devices/+/status",
    "devices/+/health",
    "devices/+/actuators/+/state",
  ]);

  clients[1].emit("message", "devices/AA:BB:CC:DD:EE:01/sensors", Buffer.from('{"temperature":30}'));
  await flush();
  expect(callback).toHaveBeenCalledTimes(1);
  expect(callback).toHaveBeenCalledWith({ temperature: 30 });
});

test("MQTT connect options and REST calls use the fresh token after resume", async () => {
  actuatorService.connect();
  await flush();
  expect(connectMock.mock.calls[0][1].password).not.toBe("t1");
  drop(clients[0]);

  token = "t2";
  actuatorService.resume();
  await flush();
  expect(connectMock.mock.calls[1][1].password).not.toBe("t2");

  await actuatorService.getState("d1:fan1");
  expect(restAuthorization[restAuthorization.length - 1]).toBe("Bearer t2");
});

test("retained health messages are kept per device and announced", async () => {
  actuatorService.connect();
  await flush();
  open(clients[0]);
  const listener = jest.fn();
  const stop = actuatorService.subscribeHealth(listener);
  const health = { uptime: 90, heap: 120000, minHeap: 90000, rssi: -61, sdBacklog: 4, mqttDrops: 0, resetReason: "power on" };
  clients[0].emit("message", "devices/AA:BB:CC:DD:EE:01/health", Buffer.from(JSON.stringify(health)));
  await flush();
  expect(clients[0].subscribe).toHaveBeenCalledWith("devices/+/health", expect.any(Function));
  expect(listener).toHaveBeenCalledTimes(1);
  expect(actuatorService.healthOf("d1")).toEqual(health);
  stop();
});

test("status messages reach status listeners without counting as activity", async () => {
  actuatorService.connect();
  await flush();
  open(clients[0]);
  const status = jest.fn();
  const activity = jest.fn();
  actuatorService.onStatus(status);
  actuatorService.onDeviceActivity(activity);
  clients[0].emit("message", "devices/AA:BB:CC:DD:EE:01/status", Buffer.from("offline"));
  clients[0].emit("message", "devices/AA:BB:CC:DD:EE:01/status", Buffer.from("garbage"));
  await flush();
  expect(status).toHaveBeenCalledTimes(1);
  expect(status).toHaveBeenCalledWith({ deviceId: "d1", status: "offline" });
  expect(activity).not.toHaveBeenCalled();
  actuatorService.offStatus(status);
  actuatorService.offDeviceActivity(activity);
});
