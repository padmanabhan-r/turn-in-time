import type { Profile, Status, Turn } from "@/lib/contract";
import { keysSaved } from "@/lib/keys/keys-saved";
import { DEMO_PROFILE } from "@/lib/profile/demo-persona";

// Conversation state for the whole screen. Shared by both builders:
// every feature reads this state and dispatches to it.

export type SessionState = {
  profile: Profile;
  ownProfile: Profile;
  turns: Turn[];
  partnerInterim: string;
  typed: string;
  wordOpen: boolean;
  keysPressed: number;
  candidates: string[];
  candidateSource: "live" | "fallback" | "none";
  status: Status;
  recalled: string[];
  savedTotal: number;
  lastSaved: number;
  demoProfile: boolean;
  demoActive: boolean;
  demoNextIndex: number;
};

export type Action =
  | { type: "profile/set"; profile: Profile; sessionOnly?: boolean; keepDemo?: boolean }
  | { type: "demo/start" }
  | { type: "demo/advance" }
  | { type: "demo/end" }
  | { type: "partner/interim"; text: string }
  | { type: "partner/final"; text: string; at: number }
  | { type: "typed/set"; text: string; countsAsKey: boolean; wordOpen?: boolean }
  | { type: "candidates/set"; list: string[]; source: "live" | "fallback" }
  | { type: "candidate/at"; index: number; text: string }
  | { type: "recall/set"; phrases: string[] }
  | { type: "status/set"; status: Status }
  | { type: "user/spoke"; text: string; at: number }
  | { type: "user/quick"; text: string; at: number };

export function initialState(profile: Profile): SessionState {
  return {
    profile,
    ownProfile: profile,
    turns: [],
    partnerInterim: "",
    typed: "",
    wordOpen: false,
    keysPressed: 0,
    candidates: [],
    candidateSource: "none",
    status: "idle",
    recalled: [],
    savedTotal: 0,
    lastSaved: 0,
    demoProfile: false,
    demoActive: false,
    demoNextIndex: 0,
  };
}

function phraseId(text: string): string {
  const slug = text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return `p-${slug || "phrase"}`;
}

function addPhrase(phrases: Profile["phrases"], text: string): Profile["phrases"] {
  const existing = phrases.find((p) => p.text === text);
  if (existing) {
    return phrases.map((p) => (p === existing ? { ...p, uses: p.uses + 1 } : p));
  }
  return [...phrases, { id: phraseId(text), text, uses: 1 }];
}

export function reducer(s: SessionState, a: Action): SessionState {
  switch (a.type) {
    case "profile/set":
      // The session-only demo persona leaves the user's own profile aside;
      // the saved profile finishing its load never replaces a demo already
      // started for this visit.
      if (a.sessionOnly) return { ...s, profile: a.profile, demoProfile: true };
      if (a.keepDemo && s.demoProfile) return { ...s, ownProfile: a.profile };
      return { ...s, profile: a.profile, ownProfile: a.profile, demoProfile: false };

    case "demo/start":
      return {
        ...s,
        profile: DEMO_PROFILE,
        demoProfile: true,
        demoActive: true,
        demoNextIndex: 0,
      };

    case "demo/advance":
      return { ...s, demoNextIndex: s.demoNextIndex + 1 };

    case "demo/end":
      return {
        ...s,
        profile: s.ownProfile,
        demoProfile: false,
        demoActive: false,
        demoNextIndex: 0,
      };

    case "partner/interim":
      return { ...s, partnerInterim: a.text };

    case "partner/final": {
      const text = a.text.trim();
      if (!text) return { ...s, partnerInterim: "", recalled: [] };
      return {
        ...s,
        partnerInterim: "",
        recalled: [],
        turns: [...s.turns, { who: "partner", text, at: a.at }],
      };
    }

    case "typed/set":
      return {
        ...s,
        typed: a.text,
        wordOpen: a.wordOpen ?? false,
        keysPressed: s.keysPressed + (a.countsAsKey ? 1 : 0),
      };

    case "candidates/set":
      return { ...s, candidates: a.list, candidateSource: a.source };

    case "candidate/at": {
      if (a.index < 0 || a.index > 4) return s;
      const candidates = [...s.candidates];
      while (candidates.length <= a.index) candidates.push("");
      candidates[a.index] = a.text;
      return { ...s, candidates };
    }

    case "recall/set":
      return { ...s, recalled: a.phrases };

    case "status/set":
      return { ...s, status: a.status };

    case "user/spoke": {
      const saved = keysSaved(a.text, s.keysPressed);
      return {
        ...s,
        turns: [...s.turns, { who: "user", text: a.text, at: a.at }],
        typed: "",
        wordOpen: false,
        keysPressed: 0,
        candidates: [],
        candidateSource: "none",
        profile: { ...s.profile, phrases: addPhrase(s.profile.phrases, a.text) },
        savedTotal: s.savedTotal + saved,
        lastSaved: saved,
      };
    }

    case "user/quick": {
      // A quick phrase holds the turn while the user is still typing: it is
      // logged in the conversation and touches nothing else — not the typed
      // letters, the keys pressed, the replies, the phrase bank or the count.
      const text = a.text.trim();
      if (!text) return s;
      return { ...s, turns: [...s.turns, { who: "user", text, at: a.at }] };
    }

    default:
      return s;
  }
}
