"use client";

import { useCallback, useSyncExternalStore } from "react";
import { useSession } from "@/lib/session/SessionProvider";

// What the app calls the person the user is talking with. Outside the demo
// the partner is "your partner" unless the user gives a name for this tab;
// in the demo it is always Sam.

export const PARTNER_KEY = "tit:partner";
export const MAX_PARTNER_NAME = 40;

export function cleanPartnerName(raw: string | null | undefined): string {
  return (raw ?? "").trim().slice(0, MAX_PARTNER_NAME);
}

function readStored(): string {
  if (typeof window === "undefined") return "";
  try {
    return cleanPartnerName(window.sessionStorage.getItem(PARTNER_KEY));
  } catch {
    return "";
  }
}

let listeners: (() => void)[] = [];

function subscribe(listener: () => void): () => void {
  listeners.push(listener);
  return () => {
    listeners = listeners.filter((candidate) => candidate !== listener);
  };
}

function getSnapshot(): string {
  return readStored();
}

function getServerSnapshot(): string {
  return "";
}

export function savePartnerName(name: string): void {
  if (typeof window === "undefined") return;
  const clean = cleanPartnerName(name);
  try {
    if (clean) window.sessionStorage.setItem(PARTNER_KEY, clean);
    else window.sessionStorage.removeItem(PARTNER_KEY);
  } catch {
    // Storage unavailable: the name still applies for this render.
  }
  for (const listener of listeners) listener();
}

export function partnerDisplayLabel(name: string): string {
  return name || "your partner";
}

export function usePartnerLabel(): {
  name: string;
  label: string;
  setName(name: string): void;
} {
  const { state } = useSession();
  const stored = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const name = state.demoActive ? "Sam" : stored;
  const label = partnerDisplayLabel(name);
  const setName = useCallback((next: string) => savePartnerName(next), []);
  return { name, label, setName };
}
