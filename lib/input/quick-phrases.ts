import type { SessionState } from "@/lib/session/reducer";

// Phrases for the moments between: holding the turn, asking for a repeat,
// saying yes or no without typing. They live outside the phrase bank because
// they are the user's, not the profile's.

export const QUICK_PHRASES: readonly string[] = [
  "Yes.",
  "No.",
  "One moment, I'm answering.",
  "Could you say that again?",
  "Not that one.",
];

export const QUICK_GROUP_ID = "quick";

// The user is mid-reply whenever the typed field has something in it.
export function isReplying(state: SessionState): boolean {
  return state.typed.trim() !== "";
}
