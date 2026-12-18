import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useListener } from "@/lib/speech/listen";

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

function install(ctor: unknown, key: "SpeechRecognition" | "webkitSpeechRecognition" = "SpeechRecognition") {
  (window as unknown as Record<string, unknown>)[key] = ctor;
}

function result(transcript: string, isFinal: boolean): ResultLike {
  return { isFinal, 0: { transcript } };
}

beforeEach(() => {
  FakeSpeechRecognition.instances = [];
  install(FakeSpeechRecognition);
});

afterEach(() => {
  delete (window as unknown as Record<string, unknown>).SpeechRecognition;
  delete (window as unknown as Record<string, unknown>).webkitSpeechRecognition;
});

describe("useListener", () => {
  it("interim results call onInterim, final results call onFinal once", () => {
    const onInterim = vi.fn();
    const onFinal = vi.fn();
    const { result: hook } = renderHook(() => useListener({ onInterim, onFinal }));

    act(() => hook.current.start());
    const recognition = FakeSpeechRecognition.instances[0];
    expect(recognition.continuous).toBe(true);
    expect(recognition.interimResults).toBe(true);
    expect(recognition.lang).toBe("en-US");

    act(() => {
      recognition.onresult?.({
        resultIndex: 0,
        results: [result("Are you coming", false)],
      });
    });
    expect(onInterim).toHaveBeenLastCalledWith("Are you coming");
    expect(onFinal).not.toHaveBeenCalled();

    act(() => {
      recognition.onresult?.({
        resultIndex: 1,
        results: [
          result("Are you coming", false),
          result("Are you coming to dinner Saturday?", true),
        ],
      });
    });
    expect(onFinal).toHaveBeenCalledTimes(1);
    expect(onFinal).toHaveBeenCalledWith("Are you coming to dinner Saturday?");
  });

  it("restarts after the browser ends the session while listening is on", () => {
    const { result: hook } = renderHook(() => useListener({ onInterim: vi.fn(), onFinal: vi.fn() }));

    act(() => hook.current.start());
    const recognition = FakeSpeechRecognition.instances[0];
    expect(recognition.start).toHaveBeenCalledTimes(1);

    act(() => recognition.onend?.());
    expect(recognition.start).toHaveBeenCalledTimes(2);
    expect(hook.current.listening).toBe(true);
  });

  it("does not restart after stop()", () => {
    const { result: hook } = renderHook(() => useListener({ onInterim: vi.fn(), onFinal: vi.fn() }));

    act(() => hook.current.start());
    const recognition = FakeSpeechRecognition.instances[0];
    act(() => hook.current.stop());
    expect(recognition.stop).toHaveBeenCalled();
    expect(hook.current.listening).toBe(false);

    act(() => recognition.onend?.());
    expect(recognition.start).toHaveBeenCalledTimes(1);
  });

  it("not-allowed error sets error 'denied' and listening false", () => {
    const { result: hook } = renderHook(() => useListener({ onInterim: vi.fn(), onFinal: vi.fn() }));

    act(() => hook.current.start());
    const recognition = FakeSpeechRecognition.instances[0];
    act(() => recognition.onerror?.({ error: "not-allowed" }));

    expect(hook.current.error).toBe("denied");
    expect(hook.current.listening).toBe(false);

    act(() => recognition.onend?.());
    expect(recognition.start).toHaveBeenCalledTimes(1);
  });

  it("network error sets an error and does not call start() again", () => {
    const { result: hook } = renderHook(() => useListener({ onInterim: vi.fn(), onFinal: vi.fn() }));

    act(() => hook.current.start());
    const recognition = FakeSpeechRecognition.instances[0];
    act(() => recognition.onerror?.({ error: "network" }));

    expect(hook.current.error).not.toBeNull();
    expect(hook.current.listening).toBe(false);

    act(() => recognition.onend?.());
    expect(recognition.start).toHaveBeenCalledTimes(1);
  });

  it("audio-capture error sets an error and does not call start() again", () => {
    const { result: hook } = renderHook(() => useListener({ onInterim: vi.fn(), onFinal: vi.fn() }));

    act(() => hook.current.start());
    const recognition = FakeSpeechRecognition.instances[0];
    act(() => recognition.onerror?.({ error: "audio-capture" }));

    expect(hook.current.error).not.toBeNull();
    expect(hook.current.listening).toBe(false);

    act(() => recognition.onend?.());
    expect(recognition.start).toHaveBeenCalledTimes(1);
  });

  it("no SpeechRecognition → supported false", () => {
    delete (window as unknown as Record<string, unknown>).SpeechRecognition;
    const { result: hook } = renderHook(() => useListener({ onInterim: vi.fn(), onFinal: vi.fn() }));

    expect(hook.current.supported).toBe(false);

    act(() => hook.current.start());
    expect(hook.current.error).toBe("unsupported");
    expect(hook.current.listening).toBe(false);
  });

  it("falls back to webkitSpeechRecognition", () => {
    delete (window as unknown as Record<string, unknown>).SpeechRecognition;
    install(FakeSpeechRecognition, "webkitSpeechRecognition");
    const { result: hook } = renderHook(() => useListener({ onInterim: vi.fn(), onFinal: vi.fn() }));

    expect(hook.current.supported).toBe(true);
    act(() => hook.current.start());
    expect(hook.current.listening).toBe(true);
  });

  it("a result while the app is speaking is ignored", () => {
    const synth = { speaking: true };
    (window as unknown as Record<string, unknown>).speechSynthesis = synth;
    const onInterim = vi.fn();
    const onFinal = vi.fn();
    const { result: hook } = renderHook(() => useListener({ onInterim, onFinal }));

    act(() => hook.current.start());
    const recognition = FakeSpeechRecognition.instances[0];
    act(() => {
      recognition.onresult?.({
        resultIndex: 0,
        results: [
          result("Yes, I'd", false),
          result("Yes, I'd love to.", true),
        ],
      });
    });

    expect(onInterim).not.toHaveBeenCalled();
    expect(onFinal).not.toHaveBeenCalled();
    delete (window as unknown as Record<string, unknown>).speechSynthesis;
  });

  it("a result 1 s after speaking ends is kept", () => {
    vi.useFakeTimers();
    try {
      const synth = { speaking: true };
      (window as unknown as Record<string, unknown>).speechSynthesis = synth;
      const onInterim = vi.fn();
      const onFinal = vi.fn();
      const { result: hook } = renderHook(() => useListener({ onInterim, onFinal }));

      act(() => hook.current.start());
      const recognition = FakeSpeechRecognition.instances[0];

      // While the app speaks, the poll sees it speaking.
      act(() => {
        vi.advanceTimersByTime(150);
      });
      synth.speaking = false;
      // The poll notices the speech stopped.
      act(() => {
        vi.advanceTimersByTime(150);
      });
      // One second later the microphone is trusted again.
      act(() => {
        vi.advanceTimersByTime(1000);
      });

      act(() => {
        recognition.onresult?.({
          resultIndex: 0,
          results: [result("Are you coming to dinner Saturday?", true)],
        });
      });

      expect(onFinal).toHaveBeenCalledWith("Are you coming to dinner Saturday?");
      delete (window as unknown as Record<string, unknown>).speechSynthesis;
    } finally {
      vi.useRealTimers();
    }
  });
});
