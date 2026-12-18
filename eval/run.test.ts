import { describe, expect, it } from "vitest";
import { keysSavedForReply, normalise } from "@/eval/run";

describe("eval keys saved", () => {
  it("counts keys saved when the intended reply was offered", () => {
    const candidates = ["Yes, why not?", "Yes, I'd love to.", "Count me in."];
    expect(keysSavedForReply(candidates, "Yes, I'd love to.", "y i l")).toBe(9);
  });

  it("a miss is not credited with the first candidate", () => {
    const candidates = ["Let me check and get back to you.", "Yes, why not?"];
    expect(keysSavedForReply(candidates, "Yes, I'd love to.", "y i l")).toBeNull();
  });

  it("matches after normalising case, spacing and punctuation", () => {
    expect(normalise("Yes, I'd  love to.")).toBe("yes id love to");
    const candidates = ["YES,  I'd love to."];
    expect(keysSavedForReply(candidates, "Yes, I'd love to.", "y i l")).toBe(9);
  });
});
