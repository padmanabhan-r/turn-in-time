import { act, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { DemoMode } from "@/components/DemoMode";
import { DEMO_SCRIPT } from "@/lib/demo/script";
import { DEMO_PROFILE, PROFILE_KEY } from "@/lib/profile/store";
import { SessionProvider, useSession } from "@/lib/session/SessionProvider";
import type { Action } from "@/lib/session/reducer";
import { saveSettings } from "@/lib/speech/settings";

const { backing } = vi.hoisted(() => ({ backing: new Map<string, unknown>() }));

vi.mock("idb-keyval", () => ({
  get: vi.fn(async (key: string) => backing.get(key)),
  set: vi.fn(async (key: string, value: unknown) => {
    backing.set(key, value);
  }),
}));

// No SpeechRecognition and no speechSynthesis on the window: the demo mode
// must still run — it speaks the partner's lines, it never listens.

let spoken: { text: string; voice: unknown }[] = [];

class FakeUtterance {
  text: string;
  voice: unknown = null;
  rate = 1;
  onend: (() => void) | null = null;
  onerror: (() => void) | null = null;

  constructor(text: string) {
    this.text = text;
  }
}

beforeEach(() => {
  localStorage.clear();
  backing.clear();
  window.history.replaceState({}, "", "/app");
  spoken = [];
  const voices = [
    { voiceURI: "meeras-voice", name: "Meera", lang: "en-IN" },
    { voiceURI: "sams-voice", name: "Sam", lang: "en-US" },
  ];
  const synth = {
    cancel: () => {},
    speak: (utterance: FakeUtterance) => {
      spoken.push({ text: utterance.text, voice: utterance.voice });
    },
    getVoices: () => voices,
    addEventListener: () => {},
    removeEventListener: () => {},
  };
  Object.assign(window, {
    speechSynthesis: synth,
    SpeechSynthesisUtterance: FakeUtterance,
  });
});

function Probe() {
  const { state } = useSession();
  return (
    <output data-testid="probe">
      {JSON.stringify({
        name: state.profile.name,
        phrases: state.profile.phrases.length,
        turns: state.turns,
      })}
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

function probe() {
  return JSON.parse(screen.getByTestId("probe").textContent ?? "{}") as {
    name: string;
    phrases: number;
    turns: { who: string; text: string; at: number }[];
  };
}

function renderDemo() {
  render(
    <SessionProvider>
      <Seed actions={[{ type: "profile/set", profile: { name: "Someone", facts: [], style: "", phrases: [] } }]} />
      <DemoMode />
      <Probe />
    </SessionProvider>,
  );
}

describe("DemoMode", () => {
  it("first visit shows Try a conversation, and it loads the demo persona", () => {
    renderDemo();
    expect(
      screen.getByRole("button", { name: /try a conversation/i }),
    ).toBeInTheDocument();

    act(() => {
      screen.getByTestId("seed").click();
    });
    expect(probe()).toMatchObject({ name: "Someone", phrases: 0 });

    act(() => {
      screen.getByRole("button", { name: /try a conversation/i }).click();
    });
    expect(probe()).toMatchObject({ name: DEMO_PROFILE.name, phrases: DEMO_PROFILE.phrases.length });
  });

  it("starting from a click speaks and shows Sam's first line at once, then Next line plays the rest", () => {
    renderDemo();
    act(() => {
      screen.getByRole("button", { name: /try a conversation/i }).click();
    });

    // The first line is already spoken and in the band.
    let state = probe();
    expect(state.turns.filter((turn) => turn.who === "partner")).toHaveLength(1);
    expect(state.turns.at(-1)).toMatchObject({ who: "partner", text: DEMO_SCRIPT[0] });
    expect(spoken.at(-1)?.text).toBe(DEMO_SCRIPT[0]);

    const next = () => screen.getByRole("button", { name: /next line/i });
    expect(DEMO_SCRIPT.length).toBeGreaterThanOrEqual(6);

    for (let i = 1; i < DEMO_SCRIPT.length; i++) {
      act(() => {
        next().click();
      });
      state = probe();
      expect(state.turns.filter((turn) => turn.who === "partner")).toHaveLength(i + 1);
      expect(state.turns.at(-1)).toMatchObject({ who: "partner", text: DEMO_SCRIPT[i] });
      // The partner's line is spoken aloud, in a voice that is not the user's.
      expect(spoken.at(-1)?.text).toBe(DEMO_SCRIPT[i]);
    }

    // The last line ends the demo and the invitation returns.
    expect(screen.queryByRole("button", { name: /next line/i })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: /try a conversation/i })).toBeInTheDocument();
  });

  it("starting from the tour or empty-state event also plays the first line at once", () => {
    renderDemo();
    act(() => {
      window.dispatchEvent(new Event("tit:start-demo"));
    });
    const state = probe();
    expect(state.turns.filter((turn) => turn.who === "partner")).toHaveLength(1);
    expect(state.turns.at(-1)).toMatchObject({ who: "partner", text: DEMO_SCRIPT[0] });
    expect(spoken.at(-1)?.text).toBe(DEMO_SCRIPT[0]);
  });

  it("on /app?demo=1 the first line waits for Next line, which speaks it", async () => {
    window.history.replaceState({}, "", "/app?demo=1");
    renderDemo();

    await waitFor(() =>
      expect(screen.getByRole("button", { name: /next line/i })).toBeInTheDocument(),
    );
    // Nothing is spoken without a click, and no partner line has arrived yet.
    expect(spoken).toHaveLength(0);
    expect(probe().turns.filter((turn) => turn.who === "partner")).toHaveLength(0);

    act(() => {
      screen.getByRole("button", { name: /next line/i }).click();
    });
    const state = probe();
    expect(state.turns.at(-1)).toMatchObject({ who: "partner", text: DEMO_SCRIPT[0] });
    expect(spoken.at(-1)?.text).toBe(DEMO_SCRIPT[0]);
  });

  it("works with no microphone and no speech synthesis", () => {
    delete (window as unknown as Record<string, unknown>).speechSynthesis;
    delete (window as unknown as Record<string, unknown>).SpeechSynthesisUtterance;
    renderDemo();

    act(() => {
      screen.getByRole("button", { name: /try a conversation/i }).click();
    });
    expect(probe().turns.at(-1)).toMatchObject({
      who: "partner",
      text: DEMO_SCRIPT[0],
    });
  });

  it("starting the demo never saves the demo profile", async () => {
    const own = { name: "Someone", facts: [], style: "", phrases: [] };
    backing.set(PROFILE_KEY, own);
    renderDemo();
    await waitFor(() => expect(probe().name).toBe("Someone"));

    act(() => {
      screen.getByRole("button", { name: /try a conversation/i }).click();
    });
    expect(probe().name).toBe(DEMO_PROFILE.name);

    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(backing.get(PROFILE_KEY)).toEqual(own);
  });

  it("the user's own profile returns when the demo ends", async () => {
    const own = { name: "Someone", facts: [], style: "", phrases: [] };
    backing.set(PROFILE_KEY, own);
    renderDemo();
    await waitFor(() => expect(probe().name).toBe("Someone"));

    act(() => {
      screen.getByRole("button", { name: /try a conversation/i }).click();
    });
    expect(probe().name).toBe(DEMO_PROFILE.name);

    for (let i = 1; i < DEMO_SCRIPT.length; i++) {
      act(() => {
        screen.getByRole("button", { name: /next line/i }).click();
      });
    }

    expect(probe().name).toBe("Someone");
    expect(backing.get(PROFILE_KEY)).toEqual(own);
  });

  it("the partner's voice differs from the user's chosen voice", () => {
    saveSettings({ voiceURI: "meeras-voice", rate: 1 });
    renderDemo();
    act(() => {
      screen.getByRole("button", { name: /try a conversation/i }).click();
    });
    expect(spoken.at(-1)?.voice).toMatchObject({ voiceURI: "sams-voice" });
    act(() => {
      screen.getByRole("button", { name: /next line/i }).click();
    });
    expect(spoken.at(-1)?.voice).toMatchObject({ voiceURI: "sams-voice" });
  });
});
