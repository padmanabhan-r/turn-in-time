import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ReplyList } from "@/components/ReplyList";
import { SessionProvider, useSession } from "@/lib/session/SessionProvider";
import type { Action } from "@/lib/session/reducer";

const CANDIDATES = [
  "Yes, I'd love to.",
  "Yes, why not?",
  "Count me in.",
  "Sorry, I can't make it.",
  "Let me check and get back to you.",
];

function Probe() {
  const { state } = useSession();
  return (
    <output data-testid="probe">
      {JSON.stringify({ typed: state.typed, keysPressed: state.keysPressed })}
    </output>
  );
}

function Seed({ actions, label = "seed" }: { actions: Action[]; label?: string }) {
  const { dispatch } = useSession();
  return (
    <button type="button" data-testid={label} onClick={() => actions.forEach(dispatch)}>
      {label}
    </button>
  );
}

function probe() {
  return JSON.parse(screen.getByTestId("probe").textContent ?? "{}") as {
    typed: string;
    keysPressed: number;
  };
}

function renderList(actions: Action[] = [], choose = vi.fn()) {
  render(
    <SessionProvider>
      <Seed actions={actions} />
      <ReplyList choose={choose} />
      <Probe />
    </SessionProvider>,
  );
  return { choose };
}

describe("ReplyList", () => {
  it("shows five numbered replies; the first row is current and alone shows keys saved", () => {
    renderList([
      { type: "candidates/set", list: CANDIDATES, source: "live" },
      { type: "typed/set", text: "y i l", countsAsKey: true },
    ]);
    act(() => {
      screen.getByTestId("seed").click();
    });

    for (let i = 0; i < 5; i++) {
      expect(screen.getByRole("button", { name: new RegExp(CANDIDATES[i]) })).toBeInTheDocument();
    }

    const rows = screen.getAllByRole("listitem");
    const current = rows.find((row) => row.querySelector('[aria-current="true"]'));
    expect(current).toBeDefined();
    expect(within(current as HTMLElement).getByText(/keys saved/)).toBeInTheDocument();
    expect(
      rows.filter((row) => within(row).queryByText(/keys saved/) !== null),
    ).toHaveLength(1);
  });

  it("a row click chooses that reply, and the sixth row speaks exactly what was typed", () => {
    const { choose } = renderList([
      { type: "candidates/set", list: CANDIDATES, source: "live" },
      { type: "typed/set", text: "y i l", countsAsKey: true },
    ]);
    act(() => {
      screen.getByTestId("seed").click();
    });

    fireEvent.click(screen.getByRole("button", { name: /Count me in\./ }));
    expect(choose).toHaveBeenCalledWith("Count me in.");

    fireEvent.click(screen.getByRole("button", { name: /Say exactly what I typed/ }));
    expect(choose).toHaveBeenCalledWith("y i l");
  });

  it("the sixth row only appears when something is typed", () => {
    render(
      <SessionProvider>
        <Seed actions={[{ type: "candidates/set", list: CANDIDATES, source: "live" }]} />
        <Seed label="type" actions={[{ type: "typed/set", text: "y i l", countsAsKey: true }]} />
        <ReplyList choose={vi.fn()} />
      </SessionProvider>,
    );
    act(() => {
      screen.getByTestId("seed").click();
    });
    expect(screen.queryByRole("button", { name: /Say exactly what I typed/ })).toBeNull();

    act(() => {
      screen.getByTestId("type").click();
    });
    expect(screen.getByRole("button", { name: /Say exactly what I typed/ })).toBeInTheDocument();
  });

  it("an edit button pulls the reply into the field without counting a key", () => {
    renderList([
      { type: "candidates/set", list: CANDIDATES, source: "live" },
      { type: "typed/set", text: "y i l", countsAsKey: true },
    ]);
    act(() => {
      screen.getByTestId("seed").click();
    });
    expect(probe().keysPressed).toBe(1);

    const edits = screen.getAllByRole("button", { name: /Edit reply/ });
    expect(edits).toHaveLength(5);

    fireEvent.click(edits[1]);
    expect(probe().typed).toBe("Yes, why not?");
    expect(probe().keysPressed).toBe(1);
  });

  it("matched initials are set in copper inside each reply", () => {
    renderList([
      { type: "candidates/set", list: CANDIDATES, source: "live" },
      { type: "typed/set", text: "y i l", countsAsKey: true },
    ]);
    act(() => {
      screen.getByTestId("seed").click();
    });

    const first = screen.getByRole("button", { name: /Yes, I'd love to\./ });
    const inks = first.querySelectorAll(".reply i");
    expect(inks).toHaveLength(3);
    expect(inks[0]?.textContent).toBe("Y");
    expect(inks[1]?.textContent).toBe("I");
    expect(inks[2]?.textContent).toBe("l");
  });

  it("missing replies show as skeleton rows", () => {
    renderList([{ type: "typed/set", text: "y", countsAsKey: true }]);
    act(() => {
      screen.getByTestId("seed").click();
    });
    const rows = screen.getAllByRole("listitem");
    expect(rows).toHaveLength(6);
    expect(document.querySelectorAll(".row.skeleton")).toHaveLength(5);
    expect(screen.getByRole("button", { name: /Say exactly what I typed/ })).toBeInTheDocument();
  });
});
