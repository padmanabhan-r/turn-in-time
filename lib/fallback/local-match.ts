import type { Phrase } from "@/lib/contract";

// Matches typed initials against the user's saved phrases, with no network.
// A single typed letter matches the first letter of a word; a longer token
// must be that whole word. The words are taken in order from the start of
// the phrase. Phrases with the most used win ties.

function bareWord(word: string): string {
  return word.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, "").toLowerCase();
}

export function localMatch(typed: string, phrases: Phrase[], n: number): string[] {
  if (n <= 0) return [];
  const tokens = typed
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean);

  const scored: { text: string; uses: number }[] = [];
  for (const phrase of phrases) {
    const words = phrase.text.split(/\s+/).map(bareWord).filter(Boolean);
    let fits = tokens.length <= words.length;
    for (let i = 0; fits && i < tokens.length; i++) {
      const token = tokens[i];
      fits = token.length === 1 ? words[i].startsWith(token) : words[i] === token;
    }
    if (fits) scored.push({ text: phrase.text, uses: phrase.uses });
  }

  scored.sort((a, b) => b.uses - a.uses);
  return scored.slice(0, n).map((entry) => entry.text);
}
