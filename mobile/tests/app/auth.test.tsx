import { Slot } from "expo-router";
import { renderRouter, screen, waitFor, fireEvent } from "expo-router/testing-library";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { Text } from "react-native";
import { ThemeProvider } from "@/theme";
import { ToastProvider } from "@/components/ui/Toast";
import { DEMO_CODE, signOut } from "@/demo/clerk";
import { STORAGE_KEYS } from "@/config/storage";
import { storage } from "@/platform/storage";
import { TERMS_VERSION } from "@/features/terms/terms";
import SignIn from "@/app/sign-in";
import SignUp from "@/app/sign-up";
import ForgotPassword from "@/app/forgot-password";

jest.mock("@/auth", () => require("@/demo/clerk"));
jest.mock("@/config/env", () => ({ env: { ...jest.requireActual("@/config/env").env, demo: true } }));

const metrics = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 0, left: 0, right: 0, bottom: 0 } };

const routes = {
  _layout: () => (
    <SafeAreaProvider initialMetrics={metrics}>
      <ThemeProvider>
        <ToastProvider>
          <Slot />
        </ToastProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  ),
  "sign-in": SignIn,
  "sign-up": SignUp,
  "forgot-password": ForgotPassword,
  dashboard: () => <Text>Dashboard home</Text>,
  welcome: () => <Text>Welcome home</Text>,
};

const open = (initialUrl: string) => renderRouter(routes, { initialUrl });
const type = (label: string, value: string) => fireEvent.changeText(screen.getByLabelText(label), value);
const press = (name: string) => fireEvent.press(screen.getByRole("button", { name }));

beforeEach(() => {
  signOut();
  storage.setItem(STORAGE_KEYS.TERMS, JSON.stringify({ version: TERMS_VERSION, at: 1 }));
});

test("sign in without agreeing to the terms goes back to welcome", async () => {
  storage.removeItem(STORAGE_KEYS.TERMS);
  await open("/sign-in");
  await waitFor(() => expect(screen).toHavePathname("/welcome"));
});

test("sign in checks empty fields before calling Clerk", async () => {
  await open("/sign-in");
  await press("Sign in");
  expect(screen.getByText("Enter your email.")).toBeTruthy();
  expect(screen.getByText("Enter your password.")).toBeTruthy();
});

test("a wrong password shows our own message", async () => {
  await open("/sign-in");
  await type("Email", "juan@farm.local");
  await type("Password", "wrong-password");
  await press("Sign in");
  expect(await screen.findByText("Wrong password. Try again or reset it.")).toBeTruthy();
  expect(screen).toHavePathname("/sign-in");
});

test("a correct password lands on the dashboard", async () => {
  await open("/sign-in");
  await type("Email", "juan@farm.local");
  await type("Password", "correct-horse");
  await press("Sign in");
  await waitFor(() => expect(screen).toHavePathname("/dashboard"));
});

test("a new device asks for the email code first", async () => {
  await open("/sign-in");
  await type("Email", "new-device@farm.local");
  await type("Password", "correct-horse");
  await press("Sign in");
  expect(await screen.findByText("Check your email")).toBeTruthy();
  await type("6-digit code", "111111");
  await press("Verify and sign in");
  expect(await screen.findByText("That code is wrong. Check the email and try again.")).toBeTruthy();
  await type("6-digit code", DEMO_CODE);
  await press("Verify and sign in");
  await waitFor(() => expect(screen).toHavePathname("/dashboard"));
});

test("sign up validates, confirms the email code, then signs in", async () => {
  await open("/sign-up");
  await type("Email", "ana@farm.local");
  await type("Password", "short");
  await press("Continue");
  expect(screen.getByText("Use at least 8 characters.")).toBeTruthy();
  await type("First name", "Ana");
  await type("Password", "long-enough-pass");
  await press("Continue");
  expect(await screen.findByText("Confirm your email")).toBeTruthy();
  expect(screen.getByText("We sent a 6-digit code to ana@farm.local.")).toBeTruthy();
  await type("6-digit code", DEMO_CODE);
  await press("Create account");
  await waitFor(() => expect(screen).toHavePathname("/dashboard"));
});

test("sign up with a used email says so", async () => {
  await open("/sign-up");
  await type("Email", "taken@farm.local");
  await type("Password", "long-enough-pass");
  await press("Continue");
  expect(await screen.findByText("This email already has an account. Sign in instead.")).toBeTruthy();
});

test("forgot password: unknown email, then a full reset", async () => {
  await open("/forgot-password");
  await type("Email", "nobody@farm.local");
  await press("Send code");
  expect(await screen.findByText("No account uses this email. Create one instead.")).toBeTruthy();
  await type("Email", "juan@farm.local");
  await press("Send code");
  expect(await screen.findByText("Set a new password")).toBeTruthy();
  await type("6-digit code", DEMO_CODE);
  await type("New password", "brand-new-pass");
  await press("Save password and sign in");
  await waitFor(() => expect(screen).toHavePathname("/dashboard"));
});

test("forgot password link carries the typed email", async () => {
  await open("/sign-in");
  await type("Email", "juan@farm.local");
  await fireEvent.press(screen.getByRole("button", { name: "Forgot your password?" }));
  expect(await screen.findByText("Reset your password")).toBeTruthy();
  expect(screen.getByLabelText("Email").props.value).toBe("juan@farm.local");
});
