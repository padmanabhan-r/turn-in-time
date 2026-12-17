// Shared request and response types for the server routes.
// Both builders depend on this file: change it only by agreement.

export type Turn = { who: "partner" | "user"; text: string; at: number };

export type Phrase = { id: string; text: string; uses: number };

export type Profile = { name: string; facts: string[]; style: string; phrases: Phrase[] };

export type SuggestRequest = {
  typed: string;
  partner: string;
  recent: Turn[];
  profile: { name: string; facts: string[]; style: string };
  recalled: string[];
};

export type SuggestEvent =
  | { type: "candidate"; index: 0 | 1 | 2 | 3 | 4; text: string }
  | { type: "done"; ms: number; source: "live" }
  | { type: "error"; code: "rate_limited" | "timeout" | "upstream" | "no_credit" };

export type RecallRequest = { partner: string; recent: Turn[]; phrases: { id: string; text: string }[] };

export type RecallResponse = { ids: string[] };

export type Status = "idle" | "loading" | "live" | "fallback" | "offline" | "rate_limited" | "no_credit";
