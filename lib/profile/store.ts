"use client";

import { get, set } from "idb-keyval";
import type { Profile } from "@/lib/contract";

// The profile lives in the browser's IndexedDB. Nothing here touches the
// network. When storage is unavailable (a private window, for instance) the
// app runs on the in-memory demo profile and says so.

export const PROFILE_KEY = "turn-in-time.profile";

// Placeholder until the demo persona lands with the recall feature.
export const DEMO_PROFILE: Profile = {
  name: "Meera",
  facts: ["Granddaughter Anu is learning the violin"],
  style: "Short, dry humour",
  phrases: [{ id: "p-yes-i-d-love-to", text: "Yes, I'd love to.", uses: 1 }],
};

export class ImportError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ImportError";
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function isValidProfile(value: unknown): value is Profile {
  if (!isRecord(value)) return false;
  if (typeof value.name !== "string" || typeof value.style !== "string") return false;
  if (!Array.isArray(value.facts) || !value.facts.every((fact) => typeof fact === "string")) {
    return false;
  }
  if (!Array.isArray(value.phrases)) return false;
  return value.phrases.every(
    (phrase) =>
      isRecord(phrase) &&
      typeof phrase.id === "string" &&
      typeof phrase.text === "string" &&
      typeof phrase.uses === "number" &&
      Number.isFinite(phrase.uses),
  );
}

function normalizeProfile(profile: Profile): Profile {
  return {
    name: profile.name,
    facts: profile.facts.map((fact) => fact.trim()).filter(Boolean),
    style: profile.style,
    phrases: profile.phrases
      .map((phrase) => ({ id: phrase.id, text: phrase.text.trim(), uses: phrase.uses }))
      .filter((phrase) => phrase.text !== ""),
  };
}

export async function loadProfile(): Promise<{ profile: Profile; persisted: boolean }> {
  try {
    const saved = await get<Profile>(PROFILE_KEY);
    if (saved && isValidProfile(saved)) {
      return { profile: saved, persisted: true };
    }
    return { profile: DEMO_PROFILE, persisted: true };
  } catch {
    return { profile: DEMO_PROFILE, persisted: false };
  }
}

export async function saveProfile(profile: Profile): Promise<void> {
  try {
    await set(PROFILE_KEY, profile);
  } catch {
    // Storage unavailable: the profile stays in memory for this visit.
  }
}

export function exportProfile(profile: Profile): Blob {
  return new Blob([JSON.stringify(profile, null, 2)], { type: "application/json" });
}

export async function importProfile(file: File): Promise<Profile> {
  let text: string;
  try {
    text = await file.text();
  } catch {
    throw new ImportError("That file could not be read.");
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new ImportError("That file is not valid JSON.");
  }

  if (!isValidProfile(parsed)) {
    throw new ImportError("That file is missing profile details.");
  }
  return normalizeProfile(parsed);
}
