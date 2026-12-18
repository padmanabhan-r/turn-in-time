import { describe, expect, it } from "vitest";
import type { Phrase } from "@/lib/contract";
import { localMatch } from "@/lib/fallback/local-match";

const phrases: Phrase[] = [
  { id: "p1", text: "Yes, I like that.", uses: 1 },
  { id: "p2", text: "Yes, I'd love to.", uses: 5 },
  { id: "p3", text: "Yes, why not?", uses: 3 },
  { id: "p4", text: "Count me in.", uses: 2 },
  { id: "p5", text: "Let me check and get back to you.", uses: 4 },
];

describe("localMatch", () => {
  it("matches word initials in order and breaks ties by uses", () => {
    const matches = localMatch("y i l", phrases, 5);
    expect(matches[0]).toBe("Yes, I'd love to.");
    expect(matches).toContain("Yes, I like that.");
    expect(matches.indexOf("Yes, I'd love to.")).toBeLessThan(
      matches.indexOf("Yes, I like that."),
    );
  });

  it("whole typed words must appear as whole words", () => {
    expect(localMatch("y i l dessert", phrases, 5)).toEqual([]);
    const bank: Phrase[] = [{ id: "p6", text: "Yes, can I bring dessert?", uses: 1 }];
    expect(localMatch("y c i b dessert", bank, 5)).toEqual(["Yes, can I bring dessert?"]);
  });

  it("returns only the phrases that fit the letters", () => {
    expect(localMatch("y w n", phrases, 5)).toEqual(["Yes, why not?"]);
  });

  it("returns [] when nothing matches", () => {
    expect(localMatch("x q z", phrases, 5)).toEqual([]);
  });

  it("caps the list at n", () => {
    expect(localMatch("y", phrases, 2)).toHaveLength(2);
  });

  it("with nothing typed, every phrase fits and the most-used come first", () => {
    expect(localMatch("", phrases, 3)).toEqual([
      "Yes, I'd love to.",
      "Let me check and get back to you.",
      "Yes, why not?",
    ]);
  });

  it("ignores leading and trailing punctuation on words", () => {
    const bank: Phrase[] = [{ id: "p7", text: "\"Wonderful,\" she said.", uses: 1 }];
    expect(localMatch("w s s", bank, 5)).toEqual(["\"Wonderful,\" she said."]);
  });
});
