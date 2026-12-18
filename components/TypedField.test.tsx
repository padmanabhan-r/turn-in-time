import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { OnScreenKeys } from "@/components/OnScreenKeys";
import { TypedField } from "@/components/TypedField";
import { SessionProvider, useSession } from "@/lib/session/SessionProvider";
import type { Action } from "@/lib/session/reducer";
import { saveInputSettings } from "@/lib/settings/input";

function Probe() {
  const { state } = useSession();
  return (
    <output data-testid="probe">
      {JSON.stringify({ typed: state.typed, keysPressed: state.keysPressed })}
    </output>
  );
}

function Seed({ actions }: { actions: Action[] }) {
  const { dispatch } = useSession();
  return (
    <button type="button" onClick={() => actions.forEach(dispatch)}>
      seed
    </button>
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

afterEach(() => {
  localStorage.clear();
});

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

  it("focuses on load, and shows the caret only while focused; otherwise a prompt", () => {
    const input = renderField();
    expect(input).toHaveFocus();
    expect(document.querySelector(".caret")).toBeInTheDocument();
    expect(screen.queryByText("Click here to type")).not.toBeInTheDocument();

    act(() => {
      input.blur();
    });
    expect(input).not.toHaveFocus();
    expect(document.querySelector(".caret")).not.toBeInTheDocument();
    expect(screen.getByText("Click here to type")).toBeInTheDocument();

    act(() => {
      input.focus();
    });
    expect(document.querySelector(".caret")).toBeInTheDocument();
  });

  it("types from anywhere on the page when focus is outside another input", () => {
    render(
      <SessionProvider>
        <TypedField />
        <button type="button">somewhere else</button>
        <Probe />
      </SessionProvider>,
    );
    const input = screen.getByLabelText("Type your reply initials");
    const button = screen.getByRole("button", { name: "somewhere else" });
    button.focus();
    expect(input).not.toHaveFocus();

    fireEvent.keyDown(button, { key: "y" });
    fireEvent.keyDown(document.body, { key: " " });
    fireEvent.keyDown(document.body, { key: "i" });
    expect(probe()).toMatchObject({ typed: "y i", keysPressed: 3 });
    expect(input).toHaveFocus();

    fireEvent.keyDown(document.body, { key: "Backspace" });
    expect(probe()).toMatchObject({ typed: "y ", keysPressed: 4 });
  });

  it("leaves keys alone while focus is in another input", () => {
    render(
      <SessionProvider>
        <TypedField />
        <input aria-label="partner box" />
        <Probe />
      </SessionProvider>,
    );
    const partnerBox = screen.getByLabelText("partner box");
    partnerBox.focus();

    fireEvent.keyDown(partnerBox, { key: "y" });
    fireEvent.keyDown(partnerBox, { key: " " });
    fireEvent.keyDown(partnerBox, { key: "Backspace" });
    expect(probe()).toMatchObject({ typed: "", keysPressed: 0 });
  });

  it("does not capture Space or Enter in one-switch mode", () => {
    saveInputSettings({ scan: true });
    render(
      <SessionProvider>
        <TypedField />
        <button type="button">somewhere else</button>
        <Probe />
      </SessionProvider>,
    );
    const button = screen.getByRole("button", { name: "somewhere else" });
    button.focus();

    fireEvent.keyDown(button, { key: " " });
    fireEvent.keyDown(button, { key: "Enter" });
    expect(probe()).toMatchObject({ typed: "", keysPressed: 0 });

    // Space pressed while the typed field itself has focus is left for the scanner too.
    const input = screen.getByLabelText("Type your reply initials");
    input.focus();
    fireEvent.keyDown(input, { key: " " });
    expect(probe()).toMatchObject({ typed: "", keysPressed: 0 });
  });

  it("takes focus after a new partner line and after a reply is spoken", () => {
    render(
      <SessionProvider>
        <Seed
          actions={[
            { type: "partner/final", text: "Are you coming?", at: 1000 },
            { type: "user/spoke", text: "Yes.", at: 2000 },
          ]}
        />
        <TypedFieldProbe />
      </SessionProvider>,
    );
    const input = screen.getByLabelText("Type your reply initials");
    expect(input).toHaveFocus();

    input.blur();
    act(() => {
      screen.getByRole("button", { name: "seed" }).click();
    });
    expect(input).toHaveFocus();
  });

  it("takes focus after an on-screen key is used", () => {
    render(
      <SessionProvider>
        <TypedField />
        <OnScreenKeys />
        <Probe />
      </SessionProvider>,
    );
    const input = screen.getByLabelText("Type your reply initials");
    input.blur();
    expect(input).not.toHaveFocus();

    fireEvent.click(screen.getByRole("button", { name: "A–F" }));
    fireEvent.click(screen.getByRole("button", { name: "B" }));
    expect(probe().typed).toBe("b");
    expect(input).toHaveFocus();

    input.blur();
    fireEvent.click(screen.getByRole("button", { name: "Space" }));
    expect(probe().typed).toBe("b ");
    expect(input).toHaveFocus();
  });

  it("shows initials big and a whole word smaller in the same row, with the caret after it", () => {
    const input = renderField();
    for (const key of ["o", "c", " ", "f", "r", "e", "s", "h"]) {
      fireEvent.keyDown(input, { key });
    }
    expect(probe().typed).toBe("o c fresh");
    const mono = document.querySelector(".mono")!;
    expect(mono.querySelectorAll(".initial")).toHaveLength(2);
    const word = mono.querySelector(".word");
    expect(word).toHaveTextContent("fresh");
    expect(mono.querySelectorAll(".space-mark")).toHaveLength(1);
    const caret = document.querySelector(".caret")!;
    expect(
      word!.compareDocumentPosition(caret) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it("Space opens a word, moves the caret, and closing it gives o c fresh t", () => {
    const input = renderField();
    for (const key of ["o", "c"]) fireEvent.keyDown(input, { key });
    expect(document.querySelectorAll(".space-mark")).toHaveLength(1);
    fireEvent.keyDown(input, { key: " " });
    const marks = document.querySelectorAll(".space-mark");
    expect(marks).toHaveLength(2);
    const caret = document.querySelector(".caret")!;
    expect(
      marks[1].compareDocumentPosition(caret) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    for (const key of ["f", "r", "e", "s", "h", " ", "t"]) {
      fireEvent.keyDown(input, { key });
    }
    expect(probe().typed).toBe("o c fresh t");
    const mono = document.querySelector(".mono")!;
    expect(mono.querySelectorAll(".initial")).toHaveLength(3);
    expect(mono.querySelector(".word")).toHaveTextContent("fresh");
  });

  it("Backspace inside the word removes one letter", () => {
    const input = renderField();
    for (const key of ["o", "c", " ", "f", "r", "e", "s", "h", " "]) {
      fireEvent.keyDown(input, { key });
    }
    expect(probe().typed).toBe("o c fresh");
    fireEvent.keyDown(input, { key: "Backspace" });
    expect(probe().typed).toBe("o c fres");
    expect(document.querySelector(".word")).toHaveTextContent("fres");
  });

  it("shows the whole-word hint under the field", () => {
    renderField();
    expect(
      screen.getByText("Space, a word, Space: adds a whole word"),
    ).toBeInTheDocument();
  });
});

function TypedFieldProbe() {
  return (
    <>
      <TypedField />
      <Probe />
    </>
  );
}
