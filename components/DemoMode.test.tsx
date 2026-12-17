import { act, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { DemoMode } from "@/components/DemoMode";
import { DEMO_SCRIPT } from "@/lib/demo/script";
import { DEMO_PROFILE } from "@/lib/profile/store";
import { SessionProvider, useSession } from "@/lib/session/SessionProvider";
import type { Action } from "@/lib/session/reducer";
import { saveSettings } from "@/lib/speech/settings";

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

  it("Next line speaks the next partner line and disables at the end", () => {
    renderDemo();
    act(() => {
      screen.getByRole("button", { name: /try a conversation/i }).click();
    });

    const next = () => screen.getByRole("button", { name: /next line/i });
    expect(DEMO_SCRIPT.length).toBeGreaterThanOrEqual(6);

    for (let i = 0; i < DEMO_SCRIPT.length; i++) {
      act(() => {
        next().click();
      });
      const state = probe();
      expect(state.turns.filter((turn) => turn.who === "partner")).toHaveLength(i + 1);
      expect(state.turns.at(-1)).toMatchObject({ who: "partner", text: DEMO_SCRIPT[i] });
      // The partner's line is spoken aloud, in a voice that is not the user's.
      expect(spoken.at(-1)?.text).toBe(DEMO_SCRIPT[i]);
    }

    expect(next()).toBeDisabled();
  });

  it("works with no microphone and no speech synthesis", () => {
    delete (window as unknown as Record<string, unknown>).speechSynthesis;
    delete (window as unknown as Record<string, unknown>).SpeechSynthesisUtterance;
    renderDemo();

    act(() => {
      screen.getByRole("button", { name: /try a conversation/i }).click();
    });
    act(() => {
      screen.getByRole("button", { name: /next line/i }).click();
    });
    expect(probe().turns.at(-1)).toMatchObject({
      who: "partner",
      text: DEMO_SCRIPT[0],
    });
  });

  it("the partner's voice differs from the user's chosen voice", () => {
    saveSettings({ voiceURI: "meeras-voice", rate: 1 });
    renderDemo();
    act(() => {
      screen.getByRole("button", { name: /try a conversation/i }).click();
    });
    act(() => {
      screen.getByRole("button", { name: /next line/i }).click();
    });
    expect(spoken.at(-1)?.voice).toMatchObject({ voiceURI: "sams-voice" });
  });
});
