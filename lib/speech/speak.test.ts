import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { speak } from "@/lib/speech/speak";

type FakeUtterance = {
  text: string;
  rate: number;
  voice: unknown;
  onend: (() => void) | null;
  onerror: (() => void) | null;
};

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

let pending: FakeUtterance | null = null;

const fakeSynth = {
  // Cancelling settles whatever was speaking, as a real cancel does.
  cancel: vi.fn(() => {
    pending?.onerror?.();
    pending = null;
  }),
  speak: vi.fn((utterance: FakeUtterance) => {
    pending = utterance;
  }),
  getVoices: vi.fn(() => [
    { voiceURI: "voice-1", name: "Test Voice", lang: "en-US", default: false, localService: true },
    { voiceURI: "voice-2", name: "Other Voice", lang: "en-GB", default: false, localService: true },
  ]),
};

function lastUtterance(): FakeUtterance {
  return fakeSynth.speak.mock.calls.at(-1)![0] as unknown as FakeUtterance;
}

beforeEach(() => {
  pending = null;
  fakeSynth.cancel.mockClear();
  fakeSynth.speak.mockClear();
  (window as unknown as Record<string, unknown>).speechSynthesis = fakeSynth;
  (window as unknown as Record<string, unknown>).SpeechSynthesisUtterance =
    FakeSpeechSynthesisUtterance;
});

afterEach(() => {
  delete (window as unknown as Record<string, unknown>).speechSynthesis;
  delete (window as unknown as Record<string, unknown>).SpeechSynthesisUtterance;
});

describe("speak", () => {
  it("cancels anything already speaking before speaking", async () => {
    const first = speak("First reply", { rate: 1 });
    const second = speak("Second reply", { rate: 1 });

    // Each call cancels first, and the second utterance is the one speaking.
    expect(fakeSynth.cancel).toHaveBeenCalledTimes(2);
    expect(fakeSynth.cancel.mock.invocationCallOrder[1]).toBeLessThan(
      fakeSynth.speak.mock.invocationCallOrder[1],
    );
    expect(lastUtterance().text).toBe("Second reply");

    lastUtterance().onend?.();
    await Promise.all([first, second]);
  });

  it("applies the chosen voice and rate, clamped to 0.7–1.3", async () => {
    const done = speak("Yes, I'd love to.", { voiceURI: "voice-2", rate: 1.2 });
    const utterance = lastUtterance();
    expect(utterance.rate).toBe(1.2);
    expect(utterance.voice).toMatchObject({ voiceURI: "voice-2" });
    utterance.onend?.();
    await done;

    const clamped = speak("Yes, why not?", { rate: 5 });
    expect(lastUtterance().rate).toBe(1.3);
    const low = speak("Ok", { rate: 0.1 });
    expect(lastUtterance().rate).toBe(0.7);
    lastUtterance().onend?.();
    await Promise.all([clamped, low]);
  });

  it("resolves without error when speech synthesis is unavailable", async () => {
    delete (window as unknown as Record<string, unknown>).speechSynthesis;
    await expect(speak("Anything", { rate: 1 })).resolves.toBeUndefined();
  });

  it("resolves after a timeout when onend never fires", async () => {
    vi.useFakeTimers();
    try {
      const silentSynth = {
        cancel: vi.fn(),
        speak: vi.fn(), // never fires onend, as Chrome sometimes does not
        getVoices: vi.fn(() => []),
      };
      (window as unknown as Record<string, unknown>).speechSynthesis = silentSynth;

      const text = "Yes, I'd love to.";
      const timeout = 1000 + 90 * text.length;
      let resolved = false;
      const done = speak(text, { rate: 1 }).then(() => {
        resolved = true;
      });

      await vi.advanceTimersByTimeAsync(timeout - 1);
      expect(resolved).toBe(false);

      await vi.advanceTimersByTimeAsync(1);
      expect(resolved).toBe(true);
      await expect(done).resolves.toBeUndefined();
    } finally {
      vi.useRealTimers();
    }
  });
});
