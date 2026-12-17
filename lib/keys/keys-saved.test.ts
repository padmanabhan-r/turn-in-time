import { describe, expect, it } from "vitest";
import { keysSaved } from "@/lib/keys/keys-saved";

describe("keysSaved", () => {
  it("counts every non-space character of the reply minus the keys pressed", () => {
    // "Yes, I'd love to." has 14 non-space characters.
    expect(keysSaved("Yes, I'd love to.", 3)).toBe(11);
  });

  it("never goes below zero", () => {
    expect(keysSaved("ok", 5)).toBe(0);
    expect(keysSaved("", 4)).toBe(0);
  });

  it("a one-key reply to a long sentence saves the whole sentence but one", () => {
    expect(keysSaved("One moment, I'm answering.", 1)).toBe(
      "Onemoment,I'manswering.".length - 1,
    );
  });

  it("spaces in the reply never count", () => {
    expect(keysSaved("a b c d", 1)).toBe(3);
  });
});
