"use client";

import { useCallback, useSyncExternalStore } from "react";

// Input settings that live outside the conversation: one-switch scanning and
// (later) dwell selection. Kept in localStorage like the voice settings, with
// the same cached-snapshot pattern.

export const INPUT_SETTINGS_KEY = "turn-in-time.input";

export const MIN_SCAN_MS = 600;
export const MAX_SCAN_MS = 2000;
export const DEFAULT_SCAN_MS = 1000;

export const MIN_DWELL_MS = 600;
export const MAX_DWELL_MS = 2000;
export const DEFAULT_DWELL_MS = 1000;

export type InputSettings = {
  scan: boolean;
  scanMs: number;
  dwell: boolean;
  dwellMs: number;
  flip: boolean;
};

export const DEFAULT_INPUT_SETTINGS: InputSettings = {
  scan: false,
  scanMs: DEFAULT_SCAN_MS,
  dwell: false,
  dwellMs: DEFAULT_DWELL_MS,
  flip: false,
};

export function clampScanMs(ms: number): number {
  if (!Number.isFinite(ms)) return DEFAULT_SCAN_MS;
  return Math.min(MAX_SCAN_MS, Math.max(MIN_SCAN_MS, ms));
}

export function clampDwellMs(ms: number): number {
  if (!Number.isFinite(ms)) return DEFAULT_DWELL_MS;
  return Math.min(MAX_DWELL_MS, Math.max(MIN_DWELL_MS, ms));
}

function cleanSettings(settings: Partial<InputSettings>): InputSettings {
  return {
    scan: settings.scan === true,
    scanMs: typeof settings.scanMs === "number" ? clampScanMs(settings.scanMs) : DEFAULT_SCAN_MS,
    dwell: settings.dwell === true,
    dwellMs: typeof settings.dwellMs === "number" ? clampDwellMs(settings.dwellMs) : DEFAULT_DWELL_MS,
    flip: settings.flip === true,
  };
}

export function parseInputSettings(raw: string | null): InputSettings {
  if (!raw) return DEFAULT_INPUT_SETTINGS;
  try {
    const parsed = JSON.parse(raw) as Partial<InputSettings>;
    return cleanSettings({
      scan: parsed.scan === true,
      scanMs: typeof parsed.scanMs === "number" ? parsed.scanMs : DEFAULT_SCAN_MS,
      dwell: parsed.dwell === true,
      dwellMs: typeof parsed.dwellMs === "number" ? parsed.dwellMs : DEFAULT_DWELL_MS,
      flip: parsed.flip === true,
    });
  } catch {
    return DEFAULT_INPUT_SETTINGS;
  }
}

function readRaw(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(INPUT_SETTINGS_KEY);
  } catch {
    return null;
  }
}

let lastRaw: string | null | undefined;
let snapshot: InputSettings = DEFAULT_INPUT_SETTINGS;

function getSnapshot(): InputSettings {
  const raw = readRaw();
  if (raw !== lastRaw) {
    snapshot = parseInputSettings(raw);
    lastRaw = raw;
  }
  return snapshot;
}

function getServerSnapshot(): InputSettings {
  return DEFAULT_INPUT_SETTINGS;
}

let listeners: (() => void)[] = [];

function notify() {
  for (const listener of listeners) listener();
}

export function subscribeInputSettings(listener: () => void): () => void {
  listeners.push(listener);
  const onStorage = () => listener();
  window.addEventListener("storage", onStorage);
  return () => {
    listeners = listeners.filter((candidate) => candidate !== listener);
    window.removeEventListener("storage", onStorage);
  };
}

export function saveInputSettings(settings: Partial<InputSettings>): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(INPUT_SETTINGS_KEY, JSON.stringify(cleanSettings(settings)));
  } catch {
    return;
  }
  notify();
}

export function useInputSettings(): {
  settings: InputSettings;
  updateSettings: (next: Partial<InputSettings>) => void;
} {
  const settings = useSyncExternalStore(subscribeInputSettings, getSnapshot, getServerSnapshot);

  const updateSettings = useCallback((next: Partial<InputSettings>) => {
    saveInputSettings(next);
  }, []);

  return { settings, updateSettings };
}
