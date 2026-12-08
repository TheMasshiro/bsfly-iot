import { Text } from "react-native";
import { act, render, screen } from "@testing-library/react-native";

import { SignedIn, SignedOut, signIn, signOut } from "@/demo/clerk";

describe("demo clerk", () => {
  beforeEach(async () => {
    await act(async () => {
      signOut();
    });
  });

  it("shows signed-out content until signIn()", async () => {
    await render(
      <>
        <SignedOut>
          <Text>out</Text>
        </SignedOut>
        <SignedIn>
          <Text>in</Text>
        </SignedIn>
      </>,
    );
    expect(screen.getByText("out")).toBeTruthy();
    expect(screen.queryByText("in")).toBeNull();

    await act(async () => {
      signIn();
    });

    expect(screen.getByText("in")).toBeTruthy();
    expect(screen.queryByText("out")).toBeNull();
  });
});
