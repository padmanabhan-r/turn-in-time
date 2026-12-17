"use client";

import { useEffect, useId, useState } from "react";
import { MAX_RATE, MIN_RATE } from "@/lib/speech/speak";
import { useSettings } from "@/lib/speech/settings";

// Voice and speaking rate. Kept small and quiet in the spoken column; the
// choice is stored in localStorage and restored on the next visit.

export function Settings() {
  const { settings, updateSettings } = useSettings();
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const voiceId = useId();
  const rateId = useId();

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
    </section>
  );
}
