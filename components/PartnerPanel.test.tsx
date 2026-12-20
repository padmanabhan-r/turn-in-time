import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PartnerPanel } from "@/components/PartnerPanel";
import { Settings } from "@/components/Settings";
import { SessionProvider, useSession } from "@/lib/session/SessionProvider";
import type { Action } from "@/lib/session/reducer";
import { saveInputSettings } from "@/lib/settings/input";

type ResultLike = { isFinal: boolean; 0: { transcript: string } };

class FakeSpeechRecognition {
  static instances: FakeSpeechRecognition[] = [];
  continuous = false;
  interimResults = false;
  lang = "";
  onresult: ((event: { resultIndex: number; results: ResultLike[] }) => void) | null = null;
  onerror: ((event: { error: string }) => void) | null = null;
  onend: (() => void) | null = null;
  start = vi.fn();
  stop = vi.fn();
  abort = vi.fn();

  constructor() {
    FakeSpeechRecognition.instances.push(this);
  }
}

function Probe() {
  const { state } = useSession();
  return (
    <output data-testid="probe">
      {JSON.stringify({ turns: state.turns, interim: state.partnerInterim })}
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
    interim: string;
  };
}

function renderPanel() {
  return render(
    <SessionProvider>
      <PartnerPanel />
      <Probe />
    </SessionProvider>,
  );
}

beforeEach(() => {
  FakeSpeechRecognition.instances = [];
  (window as unknown as Record<string, unknown>).SpeechRecognition = FakeSpeechRecognition;
});

afterEach(() => {
  delete (window as unknown as Record<string, unknown>).SpeechRecognition;
  delete (window as unknown as Record<string, unknown>).webkitSpeechRecognition;
  localStorage.clear();
  sessionStorage.clear();
});

describe("PartnerPanel", () => {
  it("no SpeechRecognition → shows the typed box and the plain message", () => {
    delete (window as unknown as Record<string, unknown>).SpeechRecognition;
    renderPanel();

    expect(
      screen.getByText("Voice input isn't available in this browser. Type what your partner says."),
    ).toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: "What they say" })).toBeInTheDocument();
  });

  it("Enter in the typed partner box dispatches partner/final and clears the box", () => {
    delete (window as unknown as Record<string, unknown>).SpeechRecognition;
    renderPanel();

    const input = screen.getByRole("textbox", { name: "What they say" });
    fireEvent.change(input, { target: { value: "Are you coming to dinner Saturday?" } });
    fireEvent.submit(input.closest("form")!);

    const state = probeState();
    expect(state.turns).toHaveLength(1);
    expect(state.turns[0]).toMatchObject({ who: "partner", text: "Are you coming to dinner Saturday?" });
    expect(input).toHaveValue("");
  });

  it("keeps the last partner line visible above the typed box after Enter", () => {
    delete (window as unknown as Record<string, unknown>).SpeechRecognition;
    renderPanel();

    const input = screen.getByRole("textbox", { name: "What they say" });
    fireEvent.change(input, { target: { value: "Are you coming to dinner Saturday?" } });
    fireEvent.submit(input.closest("form")!);

    const band = screen.getByRole("banner", { name: "Your partner" });
    const line = screen.getByText("Are you coming to dinner Saturday?");
    expect(band).toContainElement(line);
    expect(line).toHaveClass("partner");
    // The line sits above the typed box.
    expect(line.compareDocumentPosition(input) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("shows interim words in the band and turns a final line into a partner turn", () => {
    renderPanel();
    fireEvent.click(screen.getByRole("button", { name: "Listen" }));

    const recognition = FakeSpeechRecognition.instances[0];
    act(() => {
      recognition.onresult?.({
        resultIndex: 0,
        results: [{ isFinal: false, 0: { transcript: "Are you coming" } }],
      });
    });
    expect(screen.getByText("Are you coming")).toHaveClass("interim");
    expect(probeState().interim).toBe("Are you coming");

    act(() => {
      recognition.onresult?.({
        resultIndex: 0,
        results: [{ isFinal: true, 0: { transcript: "Are you coming to dinner Saturday?" } }],
      });
    });
    const state = probeState();
    expect(state.interim).toBe("");
    expect(state.turns.at(-1)).toMatchObject({ who: "partner", text: "Are you coming to dinner Saturday?" });
    expect(screen.getByText("Are you coming to dinner Saturday?")).toBeInTheDocument();
  });

  it("when the microphone is denied it shows the typed box and 'Microphone is off'", () => {
    renderPanel();
    fireEvent.click(screen.getByRole("button", { name: "Listen" }));

    const recognition = FakeSpeechRecognition.instances[0];
    act(() => recognition.onerror?.({ error: "not-allowed" }));

    expect(screen.getByText("Microphone is off")).toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: "What they say" })).toBeInTheDocument();
  });

  it("typing one key shows '<profile name> is replying…' in the partner band", async () => {
    render(
      <SessionProvider>
        <Seed
          actions={[
            { type: "partner/final", text: "Are you coming to dinner Saturday?", at: 1000 },
            { type: "typed/set", text: "y", countsAsKey: true },
          ]}
        />
        <PartnerPanel />
      </SessionProvider>,
    );
    act(() => {
      screen.getByTestId("seed").click();
    });

    expect(await screen.findByText("Replying…")).toBeInTheDocument();
  });

  it("the band never shows the typed text or a draft", async () => {
    render(
      <SessionProvider>
        <Seed
          actions={[
            { type: "partner/final", text: "Are you coming to dinner Saturday?", at: 1000 },
            { type: "typed/set", text: "y i l", countsAsKey: true },
            { type: "candidates/set", list: ["Yes, I'd love to.", "Yes, why not?"], source: "live" },
          ]}
        />
        <PartnerPanel />
      </SessionProvider>,
    );
    act(() => {
      screen.getByTestId("seed").click();
    });

    await screen.findByText("Replying…");
    const band = screen.getByRole("banner", { name: "Your partner" });
    expect(band.textContent).not.toContain("y i l");
    expect(band.textContent).not.toContain("Yes, I'd love to.");
    expect(band.textContent).not.toContain("Yes, why not?");
  });

  it("speaking a reply removes the replying line", () => {
    render(
      <SessionProvider>
        <Seed
          actions={[
            { type: "partner/final", text: "Are you coming to dinner Saturday?", at: 1000 },
            { type: "typed/set", text: "y", countsAsKey: true },
            { type: "user/spoke", text: "Yes, I'd love to.", at: 2000 },
          ]}
        />
        <PartnerPanel />
      </SessionProvider>,
    );
    act(() => {
      screen.getByTestId("seed").click();
    });

    expect(screen.queryByText(/replying…$/)).not.toBeInTheDocument();
  });

  it("clearing the field removes the replying line", () => {
    render(
      <SessionProvider>
        <Seed
          actions={[
            { type: "partner/final", text: "Are you coming to dinner Saturday?", at: 1000 },
            { type: "typed/set", text: "y", countsAsKey: true },
            { type: "typed/set", text: "", countsAsKey: false },
          ]}
        />
        <PartnerPanel />
      </SessionProvider>,
    );
    act(() => {
      screen.getByTestId("seed").click();
    });

    expect(screen.queryByText(/replying…$/)).not.toBeInTheDocument();
  });

  it("while the partner speaks again, the previous line is replaced by the fresh interim words", () => {
    render(
      <SessionProvider>
        <Seed
          actions={[
            { type: "partner/final", text: "Are you coming to dinner Saturday?", at: 1000 },
          ]}
        />
        <PartnerPanel />
      </SessionProvider>,
    );
    act(() => {
      screen.getByTestId("seed").click();
    });
    expect(screen.getByText("Are you coming to dinner Saturday?")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Listen" }));
    const recognition = FakeSpeechRecognition.instances[0];
    act(() => {
      recognition.onresult?.({
        resultIndex: 0,
        results: [{ isFinal: false, 0: { transcript: "can we meet on Sunday" } }],
      });
    });

    expect(screen.getByText("can we meet on Sunday")).toHaveClass("interim");
    expect(screen.queryByText("Are you coming to dinner Saturday?")).not.toBeInTheDocument();
    const band = screen.getByRole("banner", { name: "Your partner" });
    expect(band.textContent).not.toContain("dinner Saturday");

    act(() => {
      recognition.onresult?.({
        resultIndex: 1,
        results: [
          { isFinal: false, 0: { transcript: "can we meet on Sunday" } },
          { isFinal: true, 0: { transcript: "Can we meet on Sunday evening?" } },
        ],
      });
    });
    expect(band).toHaveTextContent("Can we meet on Sunday evening?");
    expect(band.textContent).not.toContain("dinner Saturday");
  });

  it("the setting 'Turn your partner's words to face them' adds the flipped class to the band and survives a reload", async () => {
    const first = render(
      <SessionProvider>
        <PartnerPanel />
        <Settings />
      </SessionProvider>,
    );
    expect(screen.getByRole("banner", { name: "Your partner" })).not.toHaveClass("flipped");

    fireEvent.click(screen.getByRole("checkbox", { name: "Turn your partner's words to face them" }));
    await waitFor(() =>
      expect(screen.getByRole("banner", { name: "Your partner" })).toHaveClass("flipped"),
    );

    first.unmount();
    render(
      <SessionProvider>
        <PartnerPanel />
        <Settings />
      </SessionProvider>,
    );
    await waitFor(() =>
      expect(screen.getByRole("banner", { name: "Your partner" })).toHaveClass("flipped"),
    );
  });

  it("keeps a very long partner line inside a bounded, scrolling viewport", () => {
    const longLine = Array.from({ length: 40 }, (_, i) => `word${i}`).join(" ");
    const { container } = render(
      <SessionProvider>
        <Seed actions={[{ type: "partner/final", text: longLine, at: 1000 }]} />
        <PartnerPanel />
      </SessionProvider>,
    );
    act(() => {
      screen.getByTestId("seed").click();
    });

    const band = screen.getByRole("banner", { name: "Your partner" });
    const viewport = band.querySelector(".partner-viewport");
    expect(viewport).not.toBeNull();
    const line = viewport?.querySelector(".partner");
    expect(line).toHaveClass("partner");
    expect(line?.textContent).toContain(longLine);
    expect(container.querySelector(".today b")).toHaveTextContent("0");
  });

  it("a line matching the reply just spoken is dropped", () => {
    const now = Date.now();
    render(
      <SessionProvider>
        <Seed
          actions={[
            { type: "partner/final", text: "Are you coming to dinner Saturday?", at: now - 2000 },
            { type: "user/spoke", text: "Yes, I'd love to.", at: now },
          ]}
        />
        <PartnerPanel />
        <Probe />
      </SessionProvider>,
    );
    act(() => {
      screen.getByTestId("seed").click();
    });
    expect(probeState().turns).toHaveLength(2);

    fireEvent.click(screen.getByRole("button", { name: "Listen" }));
    const recognition = FakeSpeechRecognition.instances[0];
    act(() => {
      recognition.onresult?.({
        resultIndex: 0,
        results: [{ isFinal: true, 0: { transcript: "yes id love to" } }],
      });
    });

    expect(probeState().turns).toHaveLength(2);
  });

  it("flipped, the band's text is still announced to screen readers in order", async () => {
    saveInputSettings({ flip: true });
    render(
      <SessionProvider>
        <Seed
          actions={[
            { type: "partner/final", text: "Are you coming to dinner Saturday?", at: 1000 },
            { type: "typed/set", text: "y", countsAsKey: true },
          ]}
        />
        <PartnerPanel />
      </SessionProvider>,
    );
    act(() => {
      screen.getByTestId("seed").click();
    });
    await screen.findByText("Replying…");

    const band = screen.getByRole("banner", { name: "Your partner" });
    expect(band).toHaveClass("flipped");
    const text = band.textContent ?? "";
    expect(text.indexOf("Your partner")).toBeLessThan(text.indexOf("Are you coming to dinner Saturday?"));
    expect(text.indexOf("Are you coming to dinner Saturday?")).toBeLessThan(
      text.indexOf("Replying…"),
    );
  });
  it("with no name: label Your partner, Listen, and the exact empty band copy", () => {
    renderPanel();
    const band = screen.getByRole("banner", { name: "Your partner" });
    expect(band.querySelector(".speaker")).toHaveTextContent("Your partner");
    expect(screen.getByRole("button", { name: "Listen" })).toBeInTheDocument();
    expect(
      screen.getByText("Their words will appear here when you press Listen."),
    ).toBeInTheDocument();
  });

  it("Add their name is hidden with no name, not listening and no partner turn", () => {
    renderPanel();
    expect(screen.queryByRole("button", { name: "Add their name" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Change name" })).not.toBeInTheDocument();
  });

  it("Add their name appears once listening", () => {
    renderPanel();
    expect(screen.queryByRole("button", { name: "Add their name" })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Listen" }));
    expect(screen.getByRole("button", { name: "Add their name" })).toBeInTheDocument();
  });

  it("Add their name appears after a partner turn", () => {
    render(
      <SessionProvider>
        <Seed actions={[{ type: "partner/final", text: "Are you coming to dinner?", at: 1000 }]} />
        <PartnerPanel />
      </SessionProvider>,
    );
    act(() => {
      screen.getByTestId("seed").click();
    });
    expect(screen.getByRole("button", { name: "Add their name" })).toBeInTheDocument();
  });

  it("Change name appears when a name is already set", () => {
    sessionStorage.setItem("tit:partner", "Tom");
    renderPanel();
    expect(screen.getByRole("button", { name: "Change name" })).toBeInTheDocument();
  });

  it("Add their name opens one inline input; Enter saves and the band, button and history use it", () => {
    render(
      <SessionProvider>
        <Seed actions={[{ type: "partner/final", text: "Are you coming to dinner?", at: 1000 }]} />
        <PartnerPanel />
      </SessionProvider>,
    );
    act(() => {
      screen.getByTestId("seed").click();
    });
    fireEvent.click(screen.getByRole("button", { name: "Add their name" }));
    const input = screen.getByRole("textbox", { name: "Their name" });
    fireEvent.change(input, { target: { value: "Tom" } });
    fireEvent.keyDown(input, { key: "Enter" });

    expect(screen.queryByRole("textbox", { name: "Their name" })).not.toBeInTheDocument();
    const band = screen.getByRole("banner", { name: "Your partner" });
    expect(band.querySelector(".speaker")).toHaveTextContent("Tom");
    expect(screen.getByRole("button", { name: "Listen to Tom" })).toBeInTheDocument();
    expect(sessionStorage.getItem("tit:partner")).toBe("Tom");
  });

  it("Add their name saves on blur and cancels on Escape", () => {
    render(
      <SessionProvider>
        <Seed actions={[{ type: "partner/final", text: "Are you coming to dinner?", at: 1000 }]} />
        <PartnerPanel />
      </SessionProvider>,
    );
    act(() => {
      screen.getByTestId("seed").click();
    });
    fireEvent.click(screen.getByRole("button", { name: "Add their name" }));
    const input = screen.getByRole("textbox", { name: "Their name" });
    fireEvent.change(input, { target: { value: "Asha" } });
    fireEvent.blur(input);
    expect(screen.getByRole("button", { name: "Listen to Asha" })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Change name" }));
    const again = screen.getByRole("textbox", { name: "Their name" });
    fireEvent.change(again, { target: { value: "Someone" } });
    fireEvent.keyDown(again, { key: "Escape" });
    expect(screen.queryByRole("textbox", { name: "Their name" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Listen to Asha" })).toBeInTheDocument();
    expect(sessionStorage.getItem("tit:partner")).toBe("Asha");
  });

  it("in the demo the partner is Sam and Listen reads Listen to Sam", () => {
    render(
      <SessionProvider>
        <Seed actions={[{ type: "demo/start" }]} />
        <PartnerPanel />
      </SessionProvider>,
    );
    act(() => {
      screen.getByTestId("seed").click();
    });
    const band = screen.getByRole("banner", { name: "Your partner" });
    expect(band.querySelector(".speaker")).toHaveTextContent("Sam");
    expect(screen.getByRole("button", { name: "Listen to Sam" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Add their name" })).not.toBeInTheDocument();
  });

  it("the typed partner box uses their-words copy", () => {
    delete (window as unknown as Record<string, unknown>).SpeechRecognition;
    renderPanel();
    const input = screen.getByRole("textbox", { name: "What they say" });
    expect(input).toHaveAttribute("placeholder", "Type what they say, then press Enter");
  });

});
