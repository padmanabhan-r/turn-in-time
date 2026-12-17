"use client";

// Speaking through the browser's speechSynthesis. A sentence is only spoken
// by an explicit choose action; speak() cancels whatever is already speaking
// and resolves when the sentence ends or fails, so the turn can be logged.

export const MIN_RATE = 0.7;
export const MAX_RATE = 1.3;
export const DEFAULT_RATE = 1;

export type SpeakOptions = { voiceURI?: string; rate: number };

export function clampRate(rate: number): number {
  if (!Number.isFinite(rate)) return DEFAULT_RATE;
  return Math.min(MAX_RATE, Math.max(MIN_RATE, rate));
}

export function speak(text: string, opts: SpeakOptions): Promise<void> {
  return new Promise((resolve) => {
    if (
      typeof window === "undefined" ||
      typeof window.speechSynthesis === "undefined" ||
      typeof window.SpeechSynthesisUtterance === "undefined"
    ) {
      resolve();
      return;
    }

    const synth = window.speechSynthesis;
    synth.cancel();

    const utterance = new SpeechSynthesisUtterance(text);
    const voice = synth.getVoices().find((candidate) => candidate.voiceURI === opts.voiceURI);
    if (voice) utterance.voice = voice;
    utterance.rate = clampRate(opts.rate);

    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      resolve();
    };
    utterance.onend = finish;
    utterance.onerror = finish;

    synth.speak(utterance);
  });
}
