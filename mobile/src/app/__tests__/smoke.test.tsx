import { renderRouter, screen, waitFor } from "expo-router/testing-library";
import { signOut } from "@/demo/clerk";

jest.mock("@/auth", () => require("@/demo/clerk"));
jest.mock("mqtt", () => require("@/demo/mqtt"));
jest.mock("@/config/env", () => ({ env: { ...jest.requireActual("@/config/env").env, demo: true } }));

test("signed-out start shows the welcome screen", async () => {
  signOut();
  await renderRouter("./src/app", { initialUrl: "/" });
  await waitFor(() => expect(screen).toHavePathname("/welcome"));
  expect(await screen.findByText("Watch your larvae drawers from your phone.")).toBeTruthy();
});
