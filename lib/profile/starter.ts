import type { Profile } from "@/lib/contract";

// The neutral starter set for a new user. Nothing here mentions a person,
// place or family member, so a skipped setup never sounds like someone else.

export const SETUP_KEY = "tit:setup:v1";

export const STARTER_STYLE = "Plain, warm, short sentences.";

export const STARTER_PHRASES: string[] = [
  "Yes.",
  "No.",
  "Okay.",
  "Thanks.",
  "Not now.",
  "Please wait.",
  "Please say that again.",
  "I don't understand.",
  "That's fine.",
  "Maybe later.",
  "I'd like that.",
  "Please give me a minute.",
];

function slug(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function starterProfile(name = ""): Profile {
  return {
    name: name.trim(),
    facts: [],
    style: STARTER_STYLE,
    phrases: STARTER_PHRASES.map((text) => ({
      id: `s-${slug(text)}`,
      text,
      uses: 1,
    })),
  };
}
