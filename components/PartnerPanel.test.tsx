import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PartnerPanel } from "@/components/PartnerPanel";
import { SessionProvider, useSession } from "@/lib/session/SessionProvider";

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
});

describe("PartnerPanel", () => {
  it("no SpeechRecognition → shows the typed box and the plain message", () => {
    delete (window as unknown as Record<string, unknown>).SpeechRecognition;
    renderPanel();

    expect(
      screen.getByText("Voice input isn't available in this browser. Type what your partner says."),
    ).toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: "What Sam says" })).toBeInTheDocument();
  });

  it("Enter in the typed partner box dispatches partner/final and clears the box", () => {
    delete (window as unknown as Record<string, unknown>).SpeechRecognition;
    renderPanel();

    const input = screen.getByRole("textbox", { name: "What Sam says" });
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

    const input = screen.getByRole("textbox", { name: "What Sam says" });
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
    fireEvent.click(screen.getByRole("button", { name: "Listen to Sam" }));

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
    fireEvent.click(screen.getByRole("button", { name: "Listen to Sam" }));

    const recognition = FakeSpeechRecognition.instances[0];
    act(() => recognition.onerror?.({ error: "not-allowed" }));

    expect(screen.getByText("Microphone is off")).toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: "What Sam says" })).toBeInTheDocument();
  });
});
