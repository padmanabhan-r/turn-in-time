"use client";

// A small way for the on-screen keys and the scanner to hand the keyboard
// back to the typed field after a key is pressed, so the user can keep going
// without clicking into it.

export const TYPED_FOCUS_EVENT = "turn-in-time:focus-typed";

export function requestTypedFocus(): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new Event(TYPED_FOCUS_EVENT));
}
