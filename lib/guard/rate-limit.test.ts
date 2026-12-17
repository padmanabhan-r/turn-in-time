import { describe, expect, it } from "vitest";
import { allow } from "@/lib/guard/rate-limit";

const LIMIT = 30;

describe("allow", () => {
  it("allows 30 calls inside a 10 s window and refuses the 31st", () => {
    const visitor = "visitor-a";
    for (let i = 0; i < LIMIT; i++) {
      expect(allow(visitor, 1_000 + i)).toBe(true);
    }
    expect(allow(visitor, 1_000 + LIMIT)).toBe(false);
  });

  it("each visitor has their own budget", () => {
    for (let i = 0; i < LIMIT; i++) allow("visitor-b", 5_000);
    expect(allow("visitor-b", 5_001)).toBe(false);
    expect(allow("visitor-c", 5_001)).toBe(true);
  });

  it("the window slides: calls older than 10 s no longer count", () => {
    for (let i = 0; i < LIMIT; i++) allow("visitor-d", 0);
    expect(allow("visitor-d", 10_001)).toBe(true);
    // A fresh window means a fresh budget of 30.
    for (let i = 1; i < LIMIT; i++) {
      expect(allow("visitor-d", 10_001 + i)).toBe(true);
    }
    expect(allow("visitor-d", 10_001 + LIMIT)).toBe(false);
  });
});
