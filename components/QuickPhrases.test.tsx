import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { History } from "@/components/History";
import { OnScreenKeys } from "@/components/OnScreenKeys";
import { PartnerPanel } from "@/components/PartnerPanel";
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

type Choose = (text: string, opts?: { quick?: boolean }) => void;

function Probe() {
  const { state } = useSession();
  return (
    <output data-testid="probe">
      {JSON.stringify({
        turns: state.turns,
        savedTotal: state.savedTotal,
        lastSaved: state.lastSaved,
        typed: state.typed,
        keysPressed: state.keysPressed,
        candidates: state.candidates,
        phrases: state.profile.phrases.map((phrase) => phrase.text),
      })}
    </output>
  );
}

function probeState() {
  return JSON.parse(screen.getByTestId("probe").textContent ?? "{}") as {
    turns: { who: string; text: string }[];
    savedTotal: number;
    lastSaved: number;
    typed: string;
    keysPressed: number;
    candidates: string[];
    phrases: string[];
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
  const choose = async (text: string, opts?: { quick?: boolean }) => {
    await speak(text, { rate: 1 });
    if (opts?.quick) {
      dispatch({ type: "user/quick", text, at: Date.now() });
    } else {
      dispatch({ type: "user/spoke", text, at: Date.now() });
    }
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
  it("is true whenever the typed field is not blank", () => {
    const base = initialState({ name: "Meera", facts: [], style: "", phrases: [] });
    expect(isReplying({ ...base, typed: "y" })).toBe(true);
    expect(isReplying({ ...base, typed: "   " })).toBe(false);
    expect(isReplying({ ...base, typed: "" })).toBe(false);
    expect(isReplying({ ...base, typed: "y", turns: [{ who: "partner", text: "Hi", at: 1 }] })).toBe(
      true,
    );
    expect(
      isReplying({
        ...base,
        typed: "y",
        turns: [
          { who: "partner", text: "Hi", at: 1 },
          { who: "user", text: "Hello.", at: 2 },
        ],
      }),
    ).toBe(true);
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
    expect(choose).toHaveBeenCalledWith("One moment, I'm answering.", { quick: true });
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

  it("a quick phrase mid-typing keeps typed and the replying line", async () => {
    render(
      <SessionProvider>
        <Seed
          actions={[
            { type: "partner/final", text: "Are you coming to dinner Saturday?", at: 1000 },
            { type: "typed/set", text: "y", countsAsKey: true },
            {
              type: "candidates/set",
              list: ["Yes, I'd love to.", "Yes, why not?"],
              source: "live",
            },
          ]}
        />
        <PartnerPanel />
        <Harness />
        <Probe />
      </SessionProvider>,
    );
    act(() => {
      screen.getByTestId("seed").click();
    });
    // Let the profile load settle so the replying line shows the profile name.
    await act(async () => {
      await Promise.resolve();
    });
    expect(screen.getByText("Meera is replying…")).toBeInTheDocument();

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "One moment, I'm answering." }));
    });

    const state = probeState();
    expect(state.typed).toBe("y");
    expect(state.keysPressed).toBe(1);
    expect(state.candidates).toEqual(["Yes, I'd love to.", "Yes, why not?"]);
    expect(screen.getByText("Meera is replying…")).toBeInTheDocument();
  });

  it("a quick phrase is logged in history but not added to phrases", async () => {
    render(
      <SessionProvider>
        <Seed actions={[{ type: "partner/final", text: "Are you coming?", at: 1000 }]} />
        <Harness />
        <History />
        <Probe />
      </SessionProvider>,
    );
    act(() => {
      screen.getByTestId("seed").click();
    });

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Not that one." }));
    });

    const state = probeState();
    expect(state.turns.at(-1)).toMatchObject({ who: "user", text: "Not that one." });
    expect(state.phrases).not.toContain("Not that one.");
    expect(screen.getByRole("listitem", { name: "You said" })).toHaveTextContent("Not that one.");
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

    expect(choose).toHaveBeenCalledWith("No.", { quick: true });
  });
});
