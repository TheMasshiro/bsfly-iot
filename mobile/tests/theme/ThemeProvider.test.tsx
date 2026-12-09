import { useEffect } from "react";
import { Text } from "react-native";
import { act, render } from "@testing-library/react-native";
import { storage } from "@/platform/storage";
import { ThemeProvider, useTheme } from "@/theme/ThemeProvider";

jest.mock("@react-native-async-storage/async-storage", () =>
  require("@react-native-async-storage/async-storage/jest/async-storage-mock"),
);

let mockScheme: "light" | "dark" | null = "light";
jest.mock("react-native/Libraries/Utilities/useColorScheme", () => ({
  __esModule: true,
  default: () => mockScheme,
}));

type Theme = ReturnType<typeof useTheme>;
let latest: Theme;

function Probe() {
  const theme = useTheme();
  useEffect(() => {
    latest = theme;
  });
  return <Text>{theme.mode}</Text>;
}

beforeEach(() => {
  storage.removeItem("bsfly-theme");
  mockScheme = "light";
});

test("system pref follows a dark device", async () => {
  mockScheme = "dark";
  await render(
    <ThemeProvider>
      <Probe />
    </ThemeProvider>,
  );
  expect(latest.pref).toBe("system");
  expect(latest.mode).toBe("dark");
  expect(latest.c.bg).toBe("#121518");
});

test("setPref light on a dark device wins and persists", async () => {
  mockScheme = "dark";
  await render(
    <ThemeProvider>
      <Probe />
    </ThemeProvider>,
  );
  await act(async () => latest.setPref("light"));
  expect(latest.mode).toBe("light");
  expect(storage.getItem("bsfly-theme")).toBe("light");
});
