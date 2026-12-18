"use client";

// Small helpers for building the typed field one key at a time. The typed
// value is a space-separated string of initials and whole words ("o c fresh").
//
// Space switches between initials and a word. While a word is open
// (wordOpen), letters join into that word; Space again closes it.

export type TypedInput = { text: string; wordOpen: boolean };

export function appendLetter(state: TypedInput, letter: string): TypedInput {
  const value = letter.toLowerCase();
  if (state.wordOpen) {
    return { text: `${state.text}${value}`, wordOpen: true };
  }
  if (!state.text) return { text: value, wordOpen: false };
  return { text: `${state.text} ${value}`, wordOpen: false };
}

export function appendSpace(state: TypedInput): TypedInput {
  if (state.wordOpen) {
    // Close the word; an empty open word just removes its trailing space.
    return { text: state.text.replace(/ $/, ""), wordOpen: false };
  }
  if (!state.text) return { text: "", wordOpen: true };
  return { text: `${state.text} `, wordOpen: true };
}

export function deleteLast(state: TypedInput): TypedInput | null {
  const { text, wordOpen } = state;
  if (wordOpen) {
    if (text === "" || text.endsWith(" ")) {
      // An empty open word closes.
      return { text: text.replace(/ $/, ""), wordOpen: false };
    }
    const next = text.slice(0, -1);
    // Keep the word open, even when its last letter is gone.
    return { text: next, wordOpen: true };
  }
  if (!text) return null;
  const lastSpace = text.lastIndexOf(" ");
  const lastToken = lastSpace >= 0 ? text.slice(lastSpace + 1) : text;
  if (lastToken.length > 1) {
    // Inside a closed word: remove its last letter.
    return { text: text.slice(0, -1), wordOpen: false };
  }
  // A single initial: remove it and the space before it.
  return { text: lastSpace >= 0 ? text.slice(0, lastSpace) : "", wordOpen: false };
}

// The clean string sent to the server and stored in the history.
export function typedText(state: TypedInput): string {
  return state.text.trim();
}
