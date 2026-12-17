import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { Settings } from "@/components/Settings";

const STORAGE_KEY = "turn-in-time.voice";

const voices = [
  { voiceURI: "voice-1", name: "Test Voice", lang: "en-US", default: false, localService: true },
  { voiceURI: "voice-2", name: "Other Voice", lang: "en-GB", default: false, localService: true },
];

const fakeSynth = {
  cancel: () => {},
  speak: () => {},
  getVoices: () => voices,
  addEventListener: () => {},
  removeEventListener: () => {},
};

beforeAll(() => {
  (window as unknown as Record<string, unknown>).speechSynthesis = fakeSynth;
});

afterEach(() => {
  localStorage.clear();
});

describe("Settings", () => {
  it("stores voice and rate in localStorage and restores them", async () => {
    const { unmount } = render(<Settings />);

    const voice = await screen.findByRole("combobox", { name: "Voice" });
    const rate = screen.getByRole("slider", { name: "Speaking rate" });

    fireEvent.change(voice, { target: { value: "voice-2" } });
    fireEvent.change(rate, { target: { value: "1.2" } });

    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "{}");
    expect(saved).toEqual({ voiceURI: "voice-2", rate: 1.2 });

    unmount();
    render(<Settings />);

    await waitFor(() => {
      expect(screen.getByRole("combobox", { name: "Voice" })).toHaveValue("voice-2");
    });
    expect(screen.getByRole("slider", { name: "Speaking rate" })).toHaveValue("1.2");
  });

  it("clamps a rate outside the range back to the nearest bound", () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ voiceURI: "voice-1", rate: 3 }));
    render(<Settings />);

    expect(screen.getByRole("slider", { name: "Speaking rate" })).toHaveValue("1.3");
  });
});
