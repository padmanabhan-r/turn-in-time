"use client";

import { useEffect, useId, useState } from "react";
import {
  MAX_DWELL_MS,
  MAX_SCAN_MS,
  MIN_DWELL_MS,
  MIN_SCAN_MS,
  useInputSettings,
} from "@/lib/settings/input";
import { MAX_RATE, MIN_RATE } from "@/lib/speech/speak";
import { useSettings } from "@/lib/speech/settings";

// Voice and speaking rate, and the one-switch scanning settings. Kept small
// and quiet in the spoken column; every choice is stored in localStorage and
// restored on the next visit.

export function Settings() {
  const { settings, updateSettings } = useSettings();
  const { settings: input, updateSettings: updateInput } = useInputSettings();
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const voiceId = useId();
  const rateId = useId();
  const scanId = useId();
  const scanStepId = useId();
  const dwellId = useId();
  const dwellTimeId = useId();
  const flipId = useId();

  useEffect(() => {
    if (typeof window === "undefined" || !window.speechSynthesis) return;
    const synth = window.speechSynthesis;
    const load = () => setVoices(synth.getVoices());
    load();
    synth.addEventListener("voiceschanged", load);
    return () => synth.removeEventListener("voiceschanged", load);
  }, []);

  return (
    <section className="settings" aria-label="Speech settings">
      <label className="caps" htmlFor={voiceId}>
        Voice
      </label>
      <select
        id={voiceId}
        value={settings.voiceURI}
        onChange={(event) => updateSettings({ ...settings, voiceURI: event.target.value })}
      >
        <option value="">Default voice</option>
        {voices.map((voice) => (
          <option key={voice.voiceURI} value={voice.voiceURI}>
            {voice.name} ({voice.lang})
          </option>
        ))}
      </select>

      <label className="caps" htmlFor={rateId}>
        Rate <span className="rate-value">{settings.rate.toFixed(2)}</span>
      </label>
      <input
        id={rateId}
        type="range"
        aria-label="Speaking rate"
        min={MIN_RATE}
        max={MAX_RATE}
        step={0.05}
        value={settings.rate}
        onChange={(event) => updateSettings({ ...settings, rate: Number(event.target.value) })}
      />

      <label className="caps" htmlFor={scanId}>
        One-switch mode
      </label>
      <input
        id={scanId}
        type="checkbox"
        checked={input.scan}
        onChange={(event) => updateInput({ ...input, scan: event.target.checked })}
      />

      <label className="caps" htmlFor={scanStepId}>
        Scan step <span className="rate-value">{(input.scanMs / 1000).toFixed(1)}s</span>
      </label>
      <input
        id={scanStepId}
        type="range"
        aria-label="Scan step seconds"
        min={MIN_SCAN_MS / 1000}
        max={MAX_SCAN_MS / 1000}
        step={0.1}
        value={input.scanMs / 1000}
        onChange={(event) =>
          updateInput({ ...input, scanMs: Math.round(Number(event.target.value) * 1000) })
        }
      />

      <label className="caps" htmlFor={dwellId}>
        Hover to select
      </label>
      <input
        id={dwellId}
        type="checkbox"
        checked={input.dwell}
        onChange={(event) => updateInput({ ...input, dwell: event.target.checked })}
      />

      <label className="caps" htmlFor={dwellTimeId}>
        Dwell time <span className="rate-value">{(input.dwellMs / 1000).toFixed(1)}s</span>
      </label>
      <input
        id={dwellTimeId}
        type="range"
        aria-label="Dwell time seconds"
        min={MIN_DWELL_MS / 1000}
        max={MAX_DWELL_MS / 1000}
        step={0.1}
        value={input.dwellMs / 1000}
        onChange={(event) =>
          updateInput({ ...input, dwellMs: Math.round(Number(event.target.value) * 1000) })
        }
      />

      <label className="caps" htmlFor={flipId}>
        Turn your partner&apos;s words to face them
      </label>
      <input
        id={flipId}
        type="checkbox"
        checked={input.flip}
        onChange={(event) => updateInput({ ...input, flip: event.target.checked })}
      />
    </section>
  );
}
