import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { OnScreenKeys } from "@/components/OnScreenKeys";
import { SessionProvider, useSession } from "@/lib/session/SessionProvider";

function Probe() {
  const { state } = useSession();
  return (
    <output data-testid="probe">
      {JSON.stringify({ typed: state.typed, keysPressed: state.keysPressed })}
    </output>
  );
}

function probeState() {
  return JSON.parse(screen.getByTestId("probe").textContent ?? "{}") as {
    typed: string;
    keysPressed: number;
  };
}

function renderKeys() {
  render(
    <SessionProvider>
      <OnScreenKeys />
      <Probe />
    </SessionProvider>,
  );
}

describe("OnScreenKeys", () => {
  it("opens a letter group with Back, Space and Delete, types its letters, and goes Back", () => {
    renderKeys();

    fireEvent.click(screen.getByRole("button", { name: "A–F" }));
    const labels = screen.getAllByRole("button").map((button) => button.textContent);
    expect(labels).toContain("A");
    expect(labels).toContain("Back");
    expect(labels).toContain("Space");
    expect(labels).toContain("Delete");

    fireEvent.click(screen.getByRole("button", { name: "B" }));
    expect(probeState()).toEqual({ typed: "b", keysPressed: 1 });

    fireEvent.click(screen.getByRole("button", { name: "Back" }));
    expect(screen.getByRole("button", { name: "A–F" })).toBeInTheDocument();
  });

  it("Space and Delete work inside every opened letter group", () => {
    renderKeys();

    for (const group of ["A–F", "G–L", "M–R", "S–Z"]) {
      fireEvent.click(screen.getByRole("button", { name: group }));
      expect(screen.getByRole("button", { name: "Back" })).toBeInTheDocument();
      expect(screen.getByRole("button", { name: "Space" })).toBeInTheDocument();
      expect(screen.getByRole("button", { name: "Delete" })).toBeInTheDocument();
      fireEvent.click(screen.getByRole("button", { name: "Back" }));
    }

    fireEvent.click(screen.getByRole("button", { name: "A–F" }));
    fireEvent.click(screen.getByRole("button", { name: "A" }));
    fireEvent.click(screen.getByRole("button", { name: "Space" }));
    fireEvent.click(screen.getByRole("button", { name: "B" }));
    expect(probeState().typed).toBe("a b");

    fireEvent.click(screen.getByRole("button", { name: "Delete" }));
    expect(probeState().typed).toBe("a ");
    fireEvent.click(screen.getByRole("button", { name: "Delete" }));
    expect(probeState().typed).toBe("a");
  });

  it("Space adds a separator and Delete removes the last character", () => {
    renderKeys();

    fireEvent.click(screen.getByRole("button", { name: "A–F" }));
    fireEvent.click(screen.getByRole("button", { name: "A" }));
    fireEvent.click(screen.getByRole("button", { name: "Back" }));

    fireEvent.click(screen.getByRole("button", { name: "Space" }));
    expect(probeState().typed).toBe("a ");

    fireEvent.click(screen.getByRole("button", { name: "Delete" }));
    expect(probeState()).toEqual({ typed: "a", keysPressed: 3 });
  });
});
