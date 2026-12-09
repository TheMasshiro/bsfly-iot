import { fireEvent, screen } from "@testing-library/react-native";
import { Text as RNText } from "react-native";
import { renderUI } from "../../test-utils";
import { tokens } from "@/theme";
import { Button, Segmented, Sheet, StatusPill } from "@/components/ui";

const flat = (s: unknown) => Object.assign({}, ...[s].flat(Infinity).filter(Boolean));

test("Segmented marks the selected option and reports changes", async () => {
  const onChange = jest.fn();
  await renderUI(
    <Segmented label="Range" value="a" onChange={onChange} options={[{ value: "a", label: "A" }, { value: "b", label: "B" }]} />,
  );
  expect(screen.getByRole("tab", { name: "A" }).props.accessibilityState).toMatchObject({ selected: true });
  fireEvent.press(screen.getByRole("tab", { name: "B" }));
  expect(onChange).toHaveBeenCalledWith("b");
});

test("Segmented ignores presses when disabled", async () => {
  const onChange = jest.fn();
  await renderUI(
    <Segmented label="Range" disabled value="a" onChange={onChange} options={[{ value: "a", label: "A" }, { value: "b", label: "B" }]} />,
  );
  fireEvent.press(screen.getByRole("tab", { name: "B" }));
  expect(onChange).not.toHaveBeenCalled();
});

test("StatusPill crit fills with the alarm colour", async () => {
  await renderUI(<StatusPill status="crit">Too high</StatusPill>);
  const label = screen.getByText("TOO HIGH");
  expect(flat(label.props.style).color).toBe(tokens.light.critInk);
});

test("Button busy shows a spinner and blocks presses", async () => {
  const onPress = jest.fn();
  await renderUI(<Button kind="primary" label="Save" busy onPress={onPress} />);
  fireEvent.press(screen.getByRole("button"));
  expect(onPress).not.toHaveBeenCalled();
  expect(screen.getByTestId("button-spinner")).toBeTruthy();
});

test("Sheet closes on scrim press and on back", async () => {
  const onClose = jest.fn();
  await renderUI(
    <Sheet open side="bottom" onClose={onClose}>
      <RNText>Inside</RNText>
    </Sheet>,
  );
  fireEvent.press(screen.getByTestId("sheet-scrim", { includeHiddenElements: true }));
  fireEvent(screen.getByTestId("sheet-modal"), "requestClose");
  expect(onClose).toHaveBeenCalledTimes(2);
});
