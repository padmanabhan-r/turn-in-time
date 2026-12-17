import { act, fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { TypedField } from "@/components/TypedField";
import { SessionProvider, useSession } from "@/lib/session/SessionProvider";

function Probe() {
  const { state } = useSession();
  return (
    <output data-testid="probe">
      {JSON.stringify({ typed: state.typed, keysPressed: state.keysPressed })}
    </output>
  );
}

function renderField() {
  render(
    <SessionProvider>
      <TypedField />
      <Probe />
    </SessionProvider>,
  );
  return screen.getByLabelText("Type your reply initials");
}

function probe() {
  return JSON.parse(screen.getByTestId("probe").textContent ?? "{}") as {
    typed: string;
    keysPressed: number;
  };
}

describe("TypedField", () => {
  it("the physical keyboard types letters, spaces and backspace, each counting as a key", () => {
    const input = renderField();

    act(() => {
      fireEvent.keyDown(input, { key: "y" });
    });
    act(() => {
      fireEvent.keyDown(input, { key: " " });
    });
    act(() => {
      fireEvent.keyDown(input, { key: "i" });
    });

    expect(probe()).toMatchObject({ typed: "y i", keysPressed: 3 });

    act(() => {
      fireEvent.keyDown(input, { key: "Backspace" });
    });
    expect(probe()).toMatchObject({ typed: "y ", keysPressed: 4 });

    act(() => {
      fireEvent.keyDown(input, { key: "Backspace" });
    });
    expect(probe()).toMatchObject({ typed: "y", keysPressed: 5 });
  });

  it("never opens the system keyboard, and ignores other keys", () => {
    const input = renderField();
    expect(input).toHaveAttribute("inputmode", "none");

    act(() => {
      fireEvent.keyDown(input, { key: "Enter" });
      fireEvent.keyDown(input, { key: "1" });
      fireEvent.keyDown(input, { key: "y", ctrlKey: true });
    });
    expect(probe()).toMatchObject({ typed: "", keysPressed: 0 });
  });

  it("the monogram display stays in step with the typed letters", () => {
    renderField();
    expect(screen.getByLabelText("Nothing typed yet")).toBeInTheDocument();

    act(() => {
      fireEvent.keyDown(screen.getByLabelText("Type your reply initials"), { key: "y" });
    });
    const mono = screen.getByLabelText("You typed y");
    expect(mono).toHaveTextContent("y");
  });
});
