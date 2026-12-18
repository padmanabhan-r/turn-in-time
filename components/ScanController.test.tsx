import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { OnScreenKeys } from "@/components/OnScreenKeys";
import { QuickPhrases } from "@/components/QuickPhrases";
import { ScanController } from "@/components/ScanController";
import { saveInputSettings } from "@/lib/settings/input";
import { SessionProvider, useSession } from "@/lib/session/SessionProvider";
import type { Action } from "@/lib/session/reducer";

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
    <button type="button" data-testid="seed" onClick={() => actions.forEach(dispatch)}>
      seed
    </button>
  );
}

function probeState() {
  return JSON.parse(screen.getByTestId("probe").textContent ?? "{}") as {
    typed: string;
    keysPressed: number;
  };
}

function renderScan(choose: (text: string) => void, actions: Action[] = []) {
  render(
    <SessionProvider>
      <ScanController choose={choose}>
        <Seed actions={actions} />
        <QuickPhrases choose={choose} />
        <OnScreenKeys />
        <Probe />
      </ScanController>
    </SessionProvider>,
  );
  if (actions.length > 0) {
    act(() => {
      screen.getByTestId("seed").click();
    });
  }
}

function tick(ms = 1000) {
  act(() => {
    vi.advanceTimersByTime(ms);
  });
}

function press(key: string, target: Window | Element = window) {
  fireEvent.keyDown(target, { key });
}

beforeEach(() => {
  vi.useFakeTimers();
  localStorage.clear();
  document.body.className = "";
});

afterEach(() => {
  vi.useRealTimers();
  localStorage.clear();
  delete (window as unknown as Record<string, unknown>).matchMedia;
});

describe("ScanController", () => {
  it("highlight advances one group per interval", () => {
    saveInputSettings({ scan: true, scanMs: 1000 });
    renderScan(vi.fn());

    expect(document.body).toHaveClass("scan-on");
    expect(document.querySelector('[data-scan="on"]')).toBeNull();

    tick(); // replies group → quick phrases
    expect(document.querySelector('[data-scan="on"]')).toHaveAccessibleName("Quick phrases");
    tick(); // → A–F
    expect(document.querySelector('[data-scan="on"]')?.textContent).toBe("A–F");
    tick(); // → G–L
    expect(document.querySelector('[data-scan="on"]')?.textContent).toBe("G–L");
  });

  it("Enter on the replies group then on reply 2 calls choose with reply 2", () => {
    saveInputSettings({ scan: true, scanMs: 1000 });
    const choose = vi.fn();
    renderScan(choose, [
      {
        type: "candidates/set",
        list: ["Yes, I'd love to.", "Yes, why not?", "Yes, I'll be there."],
        source: "live",
      },
    ]);

    press("Enter"); // enter the replies group, on reply 1
    tick(); // reply 2
    press("Enter");

    expect(choose).toHaveBeenCalledTimes(1);
    expect(choose).toHaveBeenCalledWith("Yes, why not?");
    // Back to the group level, starting at the replies.
    expect(document.querySelector('[data-scan="on"]')).toBeNull();
  });

  it("Enter on a letter appends it and counts a key", () => {
    saveInputSettings({ scan: true, scanMs: 1000 });
    renderScan(vi.fn());

    tick(); // replies group → quick phrases
    tick(); // → A–F
    press("Enter"); // into the letters, on A
    tick(); // B
    press("Enter");

    expect(probeState()).toEqual({ typed: "b", keysPressed: 1 });
  });

  it("scanning inside a letter group reaches Back, Space and Delete", () => {
    saveInputSettings({ scan: true, scanMs: 1000 });
    renderScan(vi.fn());

    tick(); // replies → quick phrases
    tick(); // → A–F
    press("Enter"); // into the letters, on A
    press("Enter"); // A
    expect(probeState()).toEqual({ typed: "a", keysPressed: 1 });

    for (let i = 0; i < 6; i++) tick(); // A → B … → Back
    expect(document.querySelector('[data-scan="on"]')?.textContent).toBe("Back");
    tick(); // Space
    expect(document.querySelector('[data-scan="on"]')?.textContent).toBe("Space");
    press("Enter");
    expect(probeState()).toEqual({ typed: "a ", keysPressed: 2 });

    tick(); // Delete
    expect(document.querySelector('[data-scan="on"]')?.textContent).toBe("Delete");
    press("Enter");
    expect(probeState()).toEqual({ typed: "a", keysPressed: 3 });

    tick(); // wraps to A
    expect(document.querySelector('[data-scan="on"]')?.textContent).toBe("A");
  });

  it("with reduced motion the highlight has no transition", () => {
    (window as unknown as Record<string, unknown>).matchMedia = (query: string) => ({
      matches: query === "(prefers-reduced-motion: reduce)",
      media: query,
      onchange: null,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => false,
    });
    saveInputSettings({ scan: true, scanMs: 1000 });
    renderScan(vi.fn());

    expect(document.body).toHaveClass("reduced-motion");
    tick();
    expect(document.querySelector('[data-scan="on"]')).toHaveClass("scan-static");
  });

  it("number keys 1–6 choose a reply when scanning is off", () => {
    const choose = vi.fn();
    renderScan(choose, [
      {
        type: "candidates/set",
        list: ["Yes, I'd love to.", "Yes, why not?", "Yes, I'll be there."],
        source: "live",
      },
      { type: "typed/set", text: "y i l", countsAsKey: true },
    ]);

    press("2");
    expect(choose).toHaveBeenLastCalledWith("Yes, why not?");

    press("6");
    expect(choose).toHaveBeenLastCalledWith("y i l");

    press("9");
    expect(choose).toHaveBeenCalledTimes(2);
  });

  it("leaves typing alone when the key event comes from a text field", () => {
    const choose = vi.fn();
    renderScan(choose, [
      { type: "candidates/set", list: ["Yes, I'd love to."], source: "live" },
    ]);
    const input = document.createElement("input");
    document.body.appendChild(input);

    press("1", input);
    expect(choose).not.toHaveBeenCalled();
    input.remove();
  });
});
