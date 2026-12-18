"use client";

import { useSyncExternalStore } from "react";

// The phone layout takes over below 900px wide. The server snapshot is the
// desktop layout, so the first render matches the HTML and the phone swaps in
// right after hydration.

const QUERY = "(max-width: 900px)";

function subscribe(callback: () => void): () => void {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return () => {};
  }
  const query = window.matchMedia(QUERY);
  query.addEventListener?.("change", callback);
  return () => query.removeEventListener?.("change", callback);
}

function getSnapshot(): boolean {
  return (
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia(QUERY).matches
  );
}

export function useIsPhone(): boolean {
  return useSyncExternalStore(subscribe, getSnapshot, () => false);
}
