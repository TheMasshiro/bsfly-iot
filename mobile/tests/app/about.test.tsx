import { fireEvent, screen } from "@testing-library/react-native";
import { Linking } from "react-native";
import { renderUI } from "../test-utils";
import About from "@/app/(app)/about";

test("shows the team and opens links", async () => {
  const open = jest.spyOn(Linking, "openURL").mockResolvedValue(undefined);
  await renderUI(<About />);
  expect(screen.getByText("John Christian Vicente")).toBeTruthy();
  expect(screen.getByText(/^Version /)).toBeTruthy();
  await fireEvent.press(screen.getByRole("link", { name: "Report an issue, Open a GitHub issue" }));
  expect(open).toHaveBeenCalledWith("https://github.com/TheMasshiro/bsfly-iot/issues");
});
