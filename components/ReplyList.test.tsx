import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { NEXT_DEMO_EVENT, START_DEMO_EVENT } from "@/components/DemoMode";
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

  it("before the first partner line or typed letter the reply area explains itself", () => {
    renderList();
    expect(
      screen.getByRole("heading", { name: "Your replies will appear here." }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "Press Listen when someone talks to you. Then type the first letter of each word you want to say.",
      ),
    ).toBeInTheDocument();
    expect(screen.queryByText(/Sam/)).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "No one to talk to? Try a conversation" }),
    ).toBeInTheDocument();
    expect(document.querySelectorAll(".row.skeleton")).toHaveLength(0);
  });

  it("the empty-state button starts the demo", () => {
    const listener = vi.fn();
    window.addEventListener(START_DEMO_EVENT, listener);
    try {
      renderList();
      fireEvent.click(screen.getByRole("button", { name: "No one to talk to? Try a conversation" }));
      expect(listener).toHaveBeenCalledTimes(1);
    } finally {
      window.removeEventListener(START_DEMO_EVENT, listener);
    }
  });

  it("while the demo waits for its first line, the empty state says Sam is ready and offers Next line", () => {
    const listener = vi.fn();
    window.addEventListener(NEXT_DEMO_EVENT, listener);
    try {
      renderList([{ type: "demo/start" }]);
      act(() => {
        screen.getByTestId("seed").click();
      });
      expect(
        screen.getByRole("heading", { name: "Sam is ready. Press Next line to hear his first line." }),
      ).toBeInTheDocument();
      expect(screen.queryByText(/Press Listen/)).not.toBeInTheDocument();
      expect(
        screen.queryByRole("button", { name: "No one to talk to? Try a conversation" }),
      ).not.toBeInTheDocument();
      const next = screen.getByRole("button", { name: "Next line" });
      expect(next).toHaveClass("next-line");
      fireEvent.click(next);
      expect(listener).toHaveBeenCalledTimes(1);
    } finally {
      window.removeEventListener(NEXT_DEMO_EVENT, listener);
    }
  });

  it("missing replies show as skeleton rows only while loading", () => {
    renderList([
      { type: "typed/set", text: "y", countsAsKey: true },
      { type: "status/set", status: "loading" },
    ]);
    act(() => {
      screen.getByTestId("seed").click();
    });
    const rows = screen.getAllByRole("listitem");
    expect(rows).toHaveLength(6);
    expect(document.querySelectorAll(".row.skeleton")).toHaveLength(5);
    expect(screen.getByRole("button", { name: /Say exactly what I typed/ })).toBeInTheDocument();
  });

  it("no skeleton rows appear once loading has ended", () => {
    renderList([
      { type: "typed/set", text: "y", countsAsKey: true },
      { type: "status/set", status: "idle" },
    ]);
    act(() => {
      screen.getByTestId("seed").click();
    });
    expect(document.querySelectorAll(".row.skeleton")).toHaveLength(0);
    expect(screen.queryByText("Your replies will appear here.")).not.toBeInTheDocument();
  });
});
