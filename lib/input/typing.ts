"use client";

// Small helpers for building the typed field one key at a time. The typed
// value is a space-separated string of letters and words ("y i l").

export function appendLetter(typed: string, letter: string): string {
  const value = letter.toLowerCase();
  if (!typed) return value;
  return typed.endsWith(" ") ? typed + value : `${typed} ${value}`;
}

export function appendSpace(typed: string): string | null {
  if (!typed || typed.endsWith(" ")) return null;
  return `${typed} `;
}

export function deleteLast(typed: string): string | null {
  if (!typed) return null;
  return typed.slice(0, -1);
}
