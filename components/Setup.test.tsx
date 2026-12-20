import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { Setup } from "@/components/Setup";
import { get } from "idb-keyval";
import { DEMO_SCRIPT } from "@/lib/demo/script";
import { starterProfile } from "@/lib/profile/starter";
import { SessionProvider, useSession } from "@/lib/session/SessionProvider";
import type { Action } from "@/lib/session/reducer";

const { backing } = vi.hoisted(() => ({ backing: new Map<string, unknown>() }));

vi.mock("idb-keyval", () => ({
  get: vi.fn(async (key: string) => backing.get(key)),
  set: vi.fn(async (key: string, value: unknown) => {
    backing.set(key, value);
  }),
}));

let spoken: string[] = [];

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

function Probe() {
  const { state, needsSetup, persisted } = useSession();
  return (
    <output data-testid="probe">
      {JSON.stringify({
        profile: state.profile,
        demoActive: state.demoActive,
        turns: state.turns,
        needsSetup,
        persisted,
      })}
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

function probe() {
  return JSON.parse(screen.getByTestId("probe").textContent ?? "{}") as {
    profile: ReturnType<typeof starterProfile>;
    demoActive: boolean;
    turns: { who: string; text: string }[];
    needsSetup: boolean;
    persisted: boolean;
  };
}

function renderSetup(onDone = vi.fn(), actions: Action[] = []) {
  render(
    <SessionProvider>
      <Seed actions={actions} />
      <Setup onDone={onDone} />
      <Probe />
    </SessionProvider>,
  );
  return { onDone };
}

beforeEach(() => {
  backing.clear();
  localStorage.clear();
  sessionStorage.clear();
  spoken = [];
  const voices = [{ voiceURI: "voice-1", name: "Test Voice", lang: "en-US" }];
  Object.defineProperty(window, "SpeechSynthesisUtterance", {
    value: FakeUtterance,
    configurable: true,
    writable: true,
  });
  Object.defineProperty(window, "speechSynthesis", {
    value: {
      cancel() {},
      addEventListener() {},
      removeEventListener() {},
      getVoices: () => voices,
      speak: (utterance: FakeUtterance) => spoken.push(utterance.text),
    },
    configurable: true,
  });
});

describe("Setup", () => {
  it("renders the heading and all three intro sentences word for word", () => {
    renderSetup();
    expect(screen.getByRole("heading", { name: "Turn In Time" })).toBeInTheDocument();
    expect(
      screen.getByText("You type a few letters. It offers five full replies, in your own words."),
    ).toBeInTheDocument();
    expect(
      screen.getByText("When someone talks to you, it listens and shows their words here."),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "Setting it up for someone else? Fill it in for them: their name, what they often say, and a few things about them.",
      ),
    ).toBeInTheDocument();
  });

  it("the name field says who it is for and marks itself optional", () => {
    renderSetup();
    expect(
      screen.getByRole("textbox", { name: "Name of the person who'll use this" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Optional.")).toHaveClass("setup-hint");
  });

  it("shows 12 starter phrases ticked, and unticking one leaves it out of the saved profile", async () => {
    renderSetup();
    await waitFor(() => expect(probe().needsSetup).toBe(true));
    const boxes = screen.getAllByRole("checkbox");
    expect(boxes).toHaveLength(12);
    for (const box of boxes) expect(box).toBeChecked();

    fireEvent.click(screen.getByRole("checkbox", { name: "Yes." }));
    expect(screen.getByRole("checkbox", { name: "Yes." })).not.toBeChecked();
    fireEvent.click(screen.getByRole("button", { name: "Start talking" }));

    await waitFor(() => expect(probe().needsSetup).toBe(false));
    const texts = probe().profile.phrases.map((phrase) => phrase.text);
    expect(texts).not.toContain("Yes.");
    expect(texts).toHaveLength(11);
  });

  it("Add your own adds up to 5 phrases; a 6th is refused; blanks are dropped", async () => {
    renderSetup();
    await waitFor(() => expect(probe().needsSetup).toBe(true));
    const add = screen.getByRole("button", { name: "Add your own" });
    for (let i = 0; i < 6; i++) fireEvent.click(add);
    const inputs = screen.getAllByRole("textbox", { name: /^Your phrase \d+$/ });
    expect(inputs).toHaveLength(5);
    expect(add).toBeDisabled();

    fireEvent.change(screen.getByRole("textbox", { name: "Your phrase 1" }), {
      target: { value: "Hello there." },
    });
    fireEvent.change(screen.getByRole("textbox", { name: "Your phrase 3" }), {
      target: { value: "  " },
    });
    fireEvent.change(screen.getByRole("textbox", { name: "Your phrase 4" }), {
      target: { value: "Walk daily." },
    });
    fireEvent.click(screen.getByRole("button", { name: "Start talking" }));

    await waitFor(() => expect(probe().needsSetup).toBe(false));
    const texts = probe().profile.phrases.map((phrase) => phrase.text);
    expect(texts).toContain("Hello there.");
    expect(texts).toContain("Walk daily.");
    expect(texts.filter((text) => text.trim() === "")).toHaveLength(0);
  });

  it("facts: one per line, blanks dropped, optional", async () => {
    renderSetup();
    await waitFor(() => expect(probe().needsSetup).toBe(true));
    const facts = screen.getByRole("textbox", { name: "A few things about you" });
    fireEvent.change(facts, { target: { value: "Likes tea\n\nWalks daily\n" } });
    fireEvent.click(screen.getByRole("button", { name: "Start talking" }));

    await waitFor(() => expect(probe().needsSetup).toBe(false));
    expect(probe().profile.facts).toEqual(["Likes tea", "Walks daily"]);
  });

  it("Start talking saves name, ticked plus own phrases and facts, then calls onDone", async () => {
    const { onDone } = renderSetup();
    await waitFor(() => expect(probe().needsSetup).toBe(true));
    fireEvent.change(screen.getByRole("textbox", { name: "Name of the person who'll use this" }), {
      target: { value: "Asha" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Add your own" }));
    fireEvent.change(screen.getByRole("textbox", { name: "Your phrase 1" }), {
      target: { value: "My own phrase." },
    });
    fireEvent.change(screen.getByRole("textbox", { name: "A few things about you" }), {
      target: { value: "Likes tea" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Start talking" }));

    await waitFor(() => expect(probe().needsSetup).toBe(false));
    const saved = probe().profile;
    expect(saved.name).toBe("Asha");
    expect(saved.facts).toEqual(["Likes tea"]);
    expect(saved.style).toBe("Plain, warm, short sentences.");
    expect(saved.phrases.map((phrase) => phrase.text)).toContain("My own phrase.");
    expect(saved.phrases).toHaveLength(13);
    expect(onDone).toHaveBeenCalledTimes(1);
    expect(localStorage.getItem("tit:setup:v1")).toBe("done");
  });

  it("Skip for now saves the starter profile with an empty name and calls onDone", async () => {
    const { onDone } = renderSetup();
    await waitFor(() => expect(probe().needsSetup).toBe(true));
    fireEvent.click(screen.getByRole("button", { name: "Skip for now" }));
    await waitFor(() => expect(probe().needsSetup).toBe(false));
    expect(probe().profile).toEqual(starterProfile(""));
    expect(onDone).toHaveBeenCalledTimes(1);
    expect(localStorage.getItem("tit:setup:v1")).toBe("done");
  });

  it("Just looking? starts the demo, saves nothing, and setup is still needed after the demo ends", async () => {
    renderSetup(vi.fn(), [{ type: "demo/end" }]);
    await waitFor(() => expect(probe().needsSetup).toBe(true));
    fireEvent.click(screen.getByRole("button", { name: "Just looking? Try the demo conversation" }));

    expect(probe().demoActive).toBe(true);
    expect(probe().turns.at(-1)).toMatchObject({ who: "partner", text: DEMO_SCRIPT[0] });
    expect(backing.get("turn-in-time.profile")).toBeUndefined();
    expect(localStorage.getItem("tit:setup:v1")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "seed" }));
    expect(probe().demoActive).toBe(false);
    expect(probe().needsSetup).toBe(true);
    expect(probe().profile).toEqual(starterProfile());
  });

  it("shows the not-saved notice when the browser will not keep the profile", async () => {
    vi.mocked(get).mockRejectedValueOnce(new Error("IndexedDB unavailable"));
    renderSetup();
    expect(
      await screen.findByText("This browser won't keep your profile after you close it."),
    ).toBeInTheDocument();
    expect(probe().persisted).toBe(false);
  });

  it("lists voices, and Test speaks 'Hello, this is my voice.'", async () => {
    renderSetup();
    const select = screen.getByRole("combobox", { name: "Your voice" });
    await waitFor(() => expect(select.querySelectorAll("option")).toHaveLength(2));
    fireEvent.change(select, { target: { value: "voice-1" } });
    fireEvent.click(screen.getByRole("button", { name: "Test" }));
    await waitFor(() => expect(spoken).toContain("Hello, this is my voice."));
  });

  it("the name input caps at 40 characters", () => {
    renderSetup();
    expect(screen.getByRole("textbox", { name: "Name of the person who'll use this" })).toHaveAttribute("maxlength", "40");
  });
});
