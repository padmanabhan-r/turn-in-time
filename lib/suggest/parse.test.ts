import { describe, expect, it } from "vitest";
import { cleanReply, lineSplitter } from "@/lib/suggest/parse";

describe("cleanReply", () => {
  it("strips numbering and returns the reply", () => {
    expect(cleanReply("1. Yes, I'd love to.")).toBe("Yes, I'd love to.");
    expect(cleanReply("2) Yes, why not?")).toBe("Yes, why not?");
  });

  it("strips list markers", () => {
    expect(cleanReply("- Count me in.")).toBe("Count me in.");
    expect(cleanReply("* Let me check.")).toBe("Let me check.");
  });

  it("strips wrapping quotes and a leading Reply: label", () => {
    expect(cleanReply('"Yes, I\'d love to."')).toBe("Yes, I'd love to.");
    expect(cleanReply("Reply: Count me in.")).toBe("Count me in.");
    expect(cleanReply("Reply 2: Yes.")).toBe("Yes.");
  });

  it("returns null for blank or marker-only lines", () => {
    expect(cleanReply("")).toBeNull();
    expect(cleanReply("   ")).toBeNull();
    expect(cleanReply("- - -")).toBeNull();
    expect(cleanReply("1. ")).toBeNull();
  });

  it("keeps a clean line as it is", () => {
    expect(cleanReply("Yes, I'd love to.")).toBe("Yes, I'd love to.");
  });
});

describe("lineSplitter", () => {
  it("returns completed lines once, across chunk boundaries", () => {
    const split = lineSplitter();
    expect(split("Yes, I'd lo")).toEqual([]);
    expect(split("ve to.\nYes, wh")).toEqual(["Yes, I'd love to."]);
    expect(split("at about Sunday?\n")).toEqual(["Yes, what about Sunday?"]);
  });

  it("does not repeat a line already returned", () => {
    const split = lineSplitter();
    split("Yes.\n");
    expect(split("No.\n")).toEqual(["No."]);
    expect(split("")).toEqual([]);
  });

  it("handles \\r\\n line endings and a final flush with a newline", () => {
    const split = lineSplitter();
    expect(split("Yes.\r\n")).toEqual(["Yes."]);
    expect(split("No.")).toEqual([]);
    expect(split("\n")).toEqual(["No."]);
  });
});
