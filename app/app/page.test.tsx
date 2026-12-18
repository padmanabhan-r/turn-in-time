import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import Home from "@/app/app/page";
import { SessionProvider, useSession } from "@/lib/session/SessionProvider";
import type { Action } from "@/lib/session/reducer";

class FakeSpeechSynthesisUtterance {
  text: string;
  rate = 1;
  voice: unknown = null;
  onend: (() => void) | null = null;
  onerror: (() => void) | null = null;

  constructor(text: string) {
    this.text = text;
  }
}

let currentUtterance: FakeSpeechSynthesisUtterance | null = null;
let speakCalls = 0;

const fakeSynth = {
  cancel: () => {},
  speak: (utterance: FakeSpeechSynthesisUtterance) => {
    speakCalls += 1;
    currentUtterance = utterance;
  },
  getVoices: () => [] as SpeechSynthesisVoice[],
  addEventListener: () => {},
  removeEventListener: () => {},
};

function Probe() {
  const { state } = useSession();
  return (
    <output data-testid="probe">
      {JSON.stringify({ turns: state.turns, candidates: state.candidates })}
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
    turns: { who: string; text: string; at: number }[];
    candidates: string[];
  };
}

beforeEach(() => {
  currentUtterance = null;
  speakCalls = 0;
  localStorage.setItem("tit:tour:v1", "done");
  (window as unknown as Record<string, unknown>).speechSynthesis = fakeSynth;
  (window as unknown as Record<string, unknown>).SpeechSynthesisUtterance =
    FakeSpeechSynthesisUtterance;
});

afterEach(() => {
  delete (window as unknown as Record<string, unknown>).speechSynthesis;
  delete (window as unknown as Record<string, unknown>).SpeechSynthesisUtterance;
  window.history.replaceState({}, "", "/app");
});

describe("choose, in the page", () => {
  it("dispatches user/spoke after speaking", async () => {
    render(
      <SessionProvider>
        <Home />
        <Seed
          actions={[
            { type: "candidates/set", list: ["Yes, I'd love to.", "Yes, why not?"], source: "live" },
          ]}
        />
        <Probe />
      </SessionProvider>,
    );
    act(() => {
      screen.getByTestId("seed").click();
    });

    fireEvent.click(screen.getByRole("button", { name: "Speak 1" }));

    // The turn is only logged once the sentence has been spoken.
    expect(currentUtterance?.text).toBe("Yes, I'd love to.");
    expect(probeState().turns).toHaveLength(0);

    await act(async () => {
      currentUtterance?.onend?.();
    });

    const state = probeState();
    expect(state.turns).toHaveLength(1);
    expect(state.turns[0]).toMatchObject({ who: "user", text: "Yes, I'd love to." });
    expect(state.candidates).toEqual([]);
    expect(screen.getByRole("listitem", { name: "You said" })).toHaveTextContent(
      "Yes, I'd love to.",
    );
  });

  it("choosing the same reply twice quickly logs one turn", async () => {
    render(
      <SessionProvider>
        <Home />
        <Seed
          actions={[
            { type: "candidates/set", list: ["Yes, I'd love to.", "Yes, why not?"], source: "live" },
          ]}
        />
        <Probe />
      </SessionProvider>,
    );
    act(() => {
      screen.getByTestId("seed").click();
    });

    const speakOne = screen.getByRole("button", { name: "Speak 1" });
    fireEvent.click(speakOne);
    fireEvent.click(speakOne);

    expect(speakCalls).toBe(1);
    expect(currentUtterance?.text).toBe("Yes, I'd love to.");

    await act(async () => {
      currentUtterance?.onend?.();
    });

    const state = probeState();
    expect(state.turns).toHaveLength(1);
    expect(state.turns[0]).toMatchObject({ who: "user", text: "Yes, I'd love to." });
  });

  it("?demo=1 starts the demo on arrival, and /app without it does not", async () => {
    window.history.replaceState({}, "", "/app?demo=1");
    const first = render(
      <SessionProvider>
        <Home />
      </SessionProvider>,
    );
    await waitFor(() =>
      expect(
        screen.getByRole("heading", {
          name: "Sam is ready. Press Next line to hear his first line.",
        }),
      ).toBeInTheDocument(),
    );
    expect(screen.getAllByRole("button", { name: "Next line" }).length).toBeGreaterThanOrEqual(1);
    expect(screen.queryByText(/Press Listen/)).not.toBeInTheDocument();
    first.unmount();

    window.history.replaceState({}, "", "/app");
    render(
      <SessionProvider>
        <Home />
      </SessionProvider>,
    );
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(screen.getByRole("button", { name: "Try a conversation" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Next line" })).not.toBeInTheDocument();
  });

  it("the monogram shows the typed letters", () => {
    render(
      <SessionProvider>
        <Home />
        <Seed actions={[{ type: "typed/set", text: "y i", countsAsKey: true }]} />
        <Probe />
      </SessionProvider>,
    );
    expect(screen.getByLabelText("Nothing typed yet")).toBeInTheDocument();

    act(() => {
      screen.getByTestId("seed").click();
    });
    expect(screen.getByLabelText("You typed y i")).toHaveTextContent("y i");
  });

  it("the spoken column has headed section blocks and collapsible Settings and profile", () => {
    render(
      <SessionProvider>
        <Home />
      </SessionProvider>,
    );
    expect(screen.getByRole("heading", { name: "Demo conversation" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Spoken so far" })).toBeInTheDocument();

    const settings = screen.getByText("Settings", { exact: true }).closest("details");
    const profile = screen.getByText("Your profile", { exact: true }).closest("details");
    expect(settings).not.toBeNull();
    expect(profile).not.toBeNull();
    expect(settings).not.toHaveAttribute("open");
    expect(profile).not.toHaveAttribute("open");
    expect(settings?.querySelector(".disclosure-indicator")).toBeInTheDocument();
    expect(profile?.querySelector(".disclosure-indicator")).toBeInTheDocument();
  });

  it("the Speak key stays disabled until a first reply exists", () => {
    render(
      <SessionProvider>
        <Home />
        <Seed actions={[{ type: "candidate/at", index: 0, text: "Yes, I'd love to." }]} />
        <Probe />
      </SessionProvider>,
    );

    expect(screen.getByRole("button", { name: "Replies coming" })).toBeDisabled();

    act(() => {
      screen.getByTestId("seed").click();
    });
    expect(screen.getByRole("button", { name: "Speak 1" })).toBeEnabled();
  });
});
