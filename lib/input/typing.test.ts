import { describe, expect, it } from "vitest";
import { appendLetter, appendSpace, deleteLast } from "@/lib/input/typing";

describe("typing helpers", () => {
  it("appendLetter separates letters and never doubles a space", () => {
    expect(appendLetter("", "Y")).toBe("y");
    expect(appendLetter("y", "I")).toBe("y i");
    expect(appendLetter("y i ", "L")).toBe("y i l");
    expect(appendLetter(" ", "Y")).toBe(" y");
  });

  it("appendSpace always adds a space, at the start, in the middle and at the end", () => {
    expect(appendSpace("")).toBe(" ");
    expect(appendSpace("y")).toBe("y ");
    expect(appendSpace("y i")).toBe("y i ");
    expect(appendSpace("y i ")).toBe("y i  ");
  });

  it("deleteLast removes one character, or nothing from an empty field", () => {
    expect(deleteLast("")).toBeNull();
    expect(deleteLast("y i ")).toBe("y i");
    expect(deleteLast("y i")).toBe("y ");
  });
});
