"use client";

import { useEffect } from "react";
import type { Status } from "@/lib/contract";
import { useSession } from "@/lib/session/SessionProvider";
import { requestSuggestRetry } from "@/lib/suggest/retry";

// The status line: a state dot and one plain sentence, always present. Green
// means live replies; amber means replies are coming from the user's saved
// phrases, and the sentence says why. Fallback and offline offer a retry.

const SENTENCE: Record<Status, string> = {
  idle: "Live replies",
  loading: "Live replies",
  live: "Live replies",
  fallback: "Using your saved phrases while replies catch up",
  offline: "Offline. Using your saved phrases.",
  rate_limited: "Slow down a moment. Using your saved phrases.",
  no_credit: "Live replies are paused. Using your saved phrases.",
};

function isSavedMode(status: Status): boolean {
  return (
    status === "fallback" ||
    status === "offline" ||
    status === "rate_limited" ||
    status === "no_credit"
  );
}

export function StatusLine() {
  const { state } = useSession();
  const status = state.status;
  const savedMode = isSavedMode(status);
  const canRetry = status === "fallback" || status === "offline";

  // The stylesheet switches the dot to amber and reveals the retry button
  // while the page is in saved mode.
  useEffect(() => {
    document.body.classList.toggle("saved-mode", savedMode);
    return () => document.body.classList.remove("saved-mode");
  }, [savedMode]);

  return (
    <div className="status" role="status">
      <span className="sdot" aria-hidden="true" />
      <div>
        <span>{SENTENCE[status]}</span>
        {canRetry && (
          <button type="button" data-dwell onClick={() => requestSuggestRetry()}>
            Try live replies again
          </button>
        )}
      </div>
    </div>
  );
}
