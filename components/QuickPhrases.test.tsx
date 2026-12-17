import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { OnScreenKeys } from "@/components/OnScreenKeys";
import { QuickPhrases, QUICK_PHRASES, isReplying } from "@/components/QuickPhrases";
import { ScanController } from "@/components/ScanController";
import { saveInputSettings } from "@/lib/settings/input";
import { initialState } from "@/lib/session/reducer";
import { SessionProvider, useSession } from "@/lib/session/SessionProvider";
import type { Action } from "@/lib/session/reducer";
import { speak } from "@/lib/speech/speak";

vi.mock("@/lib/keys/keys-saved", () => ({
  keysSaved: (reply: string, keys: number) =>
    Math.max(0, reply.replace(/ /g, "").length - keys),
}));

type Choose = (text: string, opts?: { countKeysSaved?: boolean }) => void;

function Probe() {
  const { state } = useSession();
  return (
    <output data-testid="probe">
      {JSON.stringify({ turns: state.turns, savedTotal: state.savedTotal, lastSaved: state.lastSaved })}
    </output>
  );
}

function probeState() {
  return JSON.parse(screen.getByTestId("probe").textContent ?? "{}") as {
    turns: { who: string; text: string }[];
    savedTotal: number;
    lastSaved: number;
  };
}

function Seed({ actions }: { actions: Action[] }) {
  const { dispatch } = useSession();
  return (
    <button type="button" data-testid="seed" onClick={() => actions.forEach(dispatch)}>
      seed
    </button>
  );
}

function Harness() {
  const { dispatch } = useSession();
  const choose = async (text: string, opts?: { countKeysSaved?: boolean }) => {
    await speak(text, { rate: 1 });
    dispatch({
      type: "user/spoke",
      text,
      at: Date.now(),
      countKeysSaved: opts?.countKeysSaved,
    });
  };
  return <QuickPhrases choose={choose} />;
}

beforeEach(() => {
  vi.useFakeTimers();
  localStorage.clear();
  document.body.className = "";
});

afterEach(() => {
  vi.useRealTimers();
  localStorage.clear();
});

describe("isReplying", () => {
  it("is true while the field has text and no user turn followed the last partner turn", () => {
    const base = initialState({ name: "Meera", facts: [], style: "", phrases: [] });
    expect(isReplying({ ...base, typed: "y" })).toBe(true);
    expect(isReplying({ ...base, typed: "   " })).toBe(false);
    expect(isReplying({ ...base, typed: "y", turns: [{ who: "partner", text: "Hi", at: 1 }] })).toBe(true);
    expect(
      isReplying({
        ...base,
        typed: "y",
        turns: [
          { who: "partner", text: "Hi", at: 1 },
          { who: "user", text: "Hello.", at: 2 },
        ],
      }),
    ).toBe(false);
  });
});

describe("QuickPhrases", () => {
  it("each quick phrase calls choose with its exact text", () => {
    const choose = vi.fn<Choose>();
    render(<QuickPhrases choose={choose} />);

    const buttons = screen.getAllByRole("button");
    expect(buttons).toHaveLength(QUICK_PHRASES.length);
    buttons.forEach((button) => fireEvent.click(button));

    expect(choose.mock.calls.map(([text]) => text)).toEqual([...QUICK_PHRASES]);
    expect(choose).toHaveBeenCalledWith("One moment, I'm answering.", { countKeysSaved: false });
  });

  it("a quick phrase does not count keys saved", async () => {
    render(
      <SessionProvider>
        <Seed actions={[{ type: "typed/set", text: "y", countsAsKey: true }]} />
        <Harness />
        <Probe />
      </SessionProvider>,
    );
    act(() => {
      screen.getByTestId("seed").click();
    });

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Yes." }));
    });

    const state = probeState();
    expect(state.turns.at(-1)).toMatchObject({ who: "user", text: "Yes." });
    expect(state.savedTotal).toBe(0);
    expect(state.lastSaved).toBe(0);
  });

  it("quick phrases are a scan group after the replies", () => {
    saveInputSettings({ scan: true, scanMs: 1000 });
    const choose = vi.fn<Choose>();
    render(
      <SessionProvider>
        <ScanController choose={choose}>
          <QuickPhrases choose={choose} />
          <OnScreenKeys />
        </ScanController>
      </SessionProvider>,
    );

    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(document.querySelector('[data-scan="on"]')).toHaveAccessibleName("Quick phrases");

    fireEvent.keyDown(window, { key: "Enter" }); // into the quick phrases, on "Yes."
    act(() => {
      vi.advanceTimersByTime(1000);
    }); // "No."
    fireEvent.keyDown(window, { key: "Enter" });

    expect(choose).toHaveBeenCalledWith("No.", { countKeysSaved: false });
  });
});
