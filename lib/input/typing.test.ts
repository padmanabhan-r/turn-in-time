import { describe, expect, it } from "vitest";
import { appendLetter, appendSpace, deleteLast, type TypedInput } from "@/lib/input/typing";

function typeKeys(keys: string): TypedInput {
  let state: TypedInput = { text: "", wordOpen: false };
  for (const key of keys) {
    if (key === "_") state = appendSpace(state);
    else if (key === "<") state = deleteLast(state) ?? state;
    else state = appendLetter(state, key);
  }
  return state;
}

describe("typing helpers", () => {
  it("letters with no Space between them stay separate initials", () => {
    expect(typeKeys("oc")).toEqual({ text: "o c", wordOpen: false });
    expect(typeKeys("yil")).toEqual({ text: "y i l", wordOpen: false });
  });

  it("Space opens a word and Space again closes it", () => {
    expect(typeKeys("oc_fresh_t")).toEqual({ text: "o c fresh t", wordOpen: false });
    expect(typeKeys("oc_fresh")).toEqual({ text: "o c fresh", wordOpen: true });
    expect(appendSpace({ text: "o c", wordOpen: false })).toEqual({
      text: "o c ",
      wordOpen: true,
    });
    expect(appendSpace({ text: "o c ", wordOpen: true })).toEqual({
      text: "o c",
      wordOpen: false,
    });
  });

  it("Backspace inside a word removes its last letter", () => {
    expect(deleteLast({ text: "o c fresh", wordOpen: true })).toEqual({
      text: "o c fres",
      wordOpen: true,
    });
    expect(deleteLast({ text: "o c fresh", wordOpen: false })).toEqual({
      text: "o c fres",
      wordOpen: false,
    });
  });

  it("Backspace on an empty open word closes the word", () => {
    expect(deleteLast({ text: "o c ", wordOpen: true })).toEqual({
      text: "o c",
      wordOpen: false,
    });
    expect(deleteLast({ text: "", wordOpen: true })).toEqual({
      text: "",
      wordOpen: false,
    });
  });

  it("Backspace on a single initial removes it and its separator", () => {
    expect(deleteLast({ text: "o c", wordOpen: false })).toEqual({
      text: "o",
      wordOpen: false,
    });
    expect(deleteLast({ text: "o", wordOpen: false })).toEqual({
      text: "",
      wordOpen: false,
    });
    expect(deleteLast({ text: "", wordOpen: false })).toBeNull();
  });
});
