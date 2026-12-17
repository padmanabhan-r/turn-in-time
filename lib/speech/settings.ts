"use client";

import { useCallback, useSyncExternalStore } from "react";
import { clampRate, DEFAULT_RATE } from "@/lib/speech/speak";

// The user's chosen speaking voice and rate, kept in localStorage so the
// choice survives a reload. A missing or unreadable value falls back to the
// browser's default voice at the default rate. Reads go through a cached
// snapshot so components re-render only when the stored value changes.

export type VoiceSettings = { voiceURI: string; rate: number };

export const VOICE_SETTINGS_KEY = "turn-in-time.voice";

export const DEFAULT_SETTINGS: VoiceSettings = { voiceURI: "", rate: DEFAULT_RATE };

function cleanSettings(settings: VoiceSettings): VoiceSettings {
  return { voiceURI: settings.voiceURI, rate: clampRate(settings.rate) };
}

export function parseSettings(raw: string | null): VoiceSettings {
  if (!raw) return DEFAULT_SETTINGS;
  try {
    const parsed = JSON.parse(raw) as Partial<VoiceSettings>;
    return cleanSettings({
      voiceURI: typeof parsed.voiceURI === "string" ? parsed.voiceURI : "",
      rate: typeof parsed.rate === "number" ? parsed.rate : DEFAULT_RATE,
    });
  } catch {
    return DEFAULT_SETTINGS;
  }
}

function readRaw(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(VOICE_SETTINGS_KEY);
  } catch {
    // Storage may be unavailable in private windows.
    return null;
  }
}

let lastRaw: string | null | undefined;
let snapshot: VoiceSettings = DEFAULT_SETTINGS;

function getSnapshot(): VoiceSettings {
  const raw = readRaw();
  if (raw !== lastRaw) {
    snapshot = parseSettings(raw);
    lastRaw = raw;
  }
  return snapshot;
}

function getServerSnapshot(): VoiceSettings {
  return DEFAULT_SETTINGS;
}

let listeners: (() => void)[] = [];

function notify() {
  for (const listener of listeners) listener();
}

export function subscribe(listener: () => void): () => void {
  listeners.push(listener);
  const onStorage = () => listener();
  window.addEventListener("storage", onStorage);
  return () => {
    listeners = listeners.filter((candidate) => candidate !== listener);
    window.removeEventListener("storage", onStorage);
  };
}

export function saveSettings(settings: VoiceSettings): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(VOICE_SETTINGS_KEY, JSON.stringify(cleanSettings(settings)));
  } catch {
    // Nothing stored; the choice still applies for this visit.
    return;
  }
  notify();
}

export function useSettings(): {
  settings: VoiceSettings;
  updateSettings: (next: VoiceSettings) => void;
} {
  const settings = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  const updateSettings = useCallback((next: VoiceSettings) => {
    saveSettings(cleanSettings(next));
  }, []);

  return { settings, updateSettings };
}
