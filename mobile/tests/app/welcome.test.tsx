import { fireEvent, screen } from "@testing-library/react-native";
import { renderUI } from "../test-utils";
import { signOut } from "@/demo/clerk";
import { STORAGE_KEYS } from "@/config/storage";
import { storage } from "@/platform/storage";
import { TERMS_UPDATED, TERMS_VERSION } from "@/features/terms/terms";
import Welcome from "@/app/welcome";

jest.mock("@/auth", () => require("@/demo/clerk"));
jest.mock("@/config/env", () => ({ env: { ...jest.requireActual("@/config/env").env, demo: true } }));

beforeEach(() => {
  signOut();
  storage.removeItem(STORAGE_KEYS.TERMS);
});

const signInButton = () => screen.getByRole("button", { name: /sign in/i });

test("first visit asks to agree and keeps sign in locked", async () => {
  await renderUI(<Welcome />);
  expect(screen.getByRole("checkbox", { name: "I agree to the terms and conditions" })).toBeTruthy();
  expect(signInButton()).toBeDisabled();
});

test("agreeing in the sheet unlocks sign in and is remembered", async () => {
  const first = await renderUI(<Welcome />);
  await fireEvent.press(screen.getByRole("checkbox"));
  expect(screen.getByText(`Last updated ${TERMS_UPDATED}`)).toBeTruthy();
  await fireEvent.press(screen.getByRole("button", { name: "I agree" }));
  expect(signInButton()).toBeEnabled();
  expect(screen.getByText(/You agreed to the terms on/)).toBeTruthy();
  expect(JSON.parse(storage.getItem(STORAGE_KEYS.TERMS) ?? "{}").version).toBe(TERMS_VERSION);
  await first.unmount();
  await renderUI(<Welcome />);
  expect(screen.queryByRole("checkbox")).toBeNull();
  expect(signInButton()).toBeEnabled();
});

test("closing without agreeing shows the error and stays locked", async () => {
  await renderUI(<Welcome />);
  await fireEvent.press(screen.getByRole("checkbox"));
  await fireEvent.press(screen.getByRole("button", { name: "Not now" }));
  expect(screen.getByText("You must agree to the terms to continue")).toBeTruthy();
  expect(signInButton()).toBeDisabled();
  expect(storage.getItem(STORAGE_KEYS.TERMS)).toBeNull();
});

test("an older acceptance asks again and says the terms changed", async () => {
  storage.setItem(STORAGE_KEYS.TERMS, JSON.stringify({ version: "2025-01-01", at: 1 }));
  await renderUI(<Welcome />);
  expect(screen.getByText(`The terms changed on ${TERMS_UPDATED}. Read and agree to them again.`)).toBeTruthy();
  expect(signInButton()).toBeDisabled();
});

test("read them opens the terms without the agree buttons", async () => {
  storage.setItem(STORAGE_KEYS.TERMS, JSON.stringify({ version: TERMS_VERSION, at: 1 }));
  await renderUI(<Welcome />);
  await fireEvent.press(screen.getByRole("button", { name: "Read them" }));
  expect(screen.getByText("7. Cookies and Local Storage")).toBeTruthy();
  expect(screen.queryByRole("button", { name: "I agree" })).toBeNull();
});
