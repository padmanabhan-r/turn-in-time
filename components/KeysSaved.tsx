"use client";

import { useSession } from "@/lib/session/SessionProvider";

// Announces each turn's savings to screen readers, politely. The visible
// counts live on the partner band (today's total) and the current reply row
// (this turn); this region carries the same numbers to assistive tech.

export function KeysSaved() {
  const { state } = useSession();
  return (
    <p className="sr-only" aria-live="polite" aria-atomic="true">
      Keys saved: {state.lastSaved} this turn · {state.savedTotal} today
    </p>
  );
}
