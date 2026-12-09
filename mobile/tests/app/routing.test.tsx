import { renderRouter, screen, waitFor } from "expo-router/testing-library";
import { Dimensions } from "react-native";
import { signIn, signOut } from "@/demo/clerk";
import { actuatorService } from "@/services/socket/socket";

jest.mock("@/auth", () => require("@/demo/clerk"));
jest.mock("mqtt", () => require("@/demo/mqtt"));
jest.mock("@/config/env", () => ({ env: { ...jest.requireActual("@/config/env").env, demo: true } }));

const setWidth = (width: number) => {
  jest.spyOn(Dimensions, "get").mockReturnValue({ width, height: 900, scale: 2, fontScale: 1 });
};

beforeEach(() => {
  jest.spyOn(actuatorService, "connect").mockImplementation(() => undefined);
  jest.spyOn(actuatorService, "resume").mockImplementation(() => undefined);
});

afterEach(() => jest.restoreAllMocks());

test("signed out deep link to /data/backup lands on /welcome", async () => {
  signOut();
  await renderRouter("./src/app", { initialUrl: "/data/backup" });
  await waitFor(() => expect(screen).toHavePathname("/welcome"));
});

test("signed in deep link to /data/backup stays", async () => {
  signIn();
  await renderRouter("./src/app", { initialUrl: "/data/backup" });
  await screen.findByText("Export data");
  expect(screen).toHavePathname("/data/backup");
});

test("phone width shows the dock, wide shows the side nav", async () => {
  signIn();
  setWidth(360);
  const phone = await renderRouter("./src/app", { initialUrl: "/dashboard" });
  expect(await screen.findByTestId("bottom-nav")).toBeTruthy();
  expect(screen.queryByTestId("side-nav")).toBeNull();
  phone.unmount();
  setWidth(1280);
  await renderRouter("./src/app", { initialUrl: "/dashboard" });
  expect(await screen.findByTestId("side-nav")).toBeTruthy();
  expect(screen.getAllByRole("link")).toHaveLength(7);
});
