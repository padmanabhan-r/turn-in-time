import { describe, expect, it } from "vitest";
import { STARTER_PHRASES, STARTER_STYLE, starterProfile } from "@/lib/profile/starter";

describe("starter profile", () => {
  it("has 12 neutral phrases, none mentioning a person, place or family member", () => {
    expect(STARTER_PHRASES).toHaveLength(12);
    const personal =
      /\b(ravi|anu|lakshmi|priya|meera|sam|kochi|kerala|chennai|bengaluru|granddaughter|son|sister|wife|family|coffee|chilli|violin|blasters|knee)\b/i;
    for (const phrase of STARTER_PHRASES) {
      expect(phrase).not.toMatch(personal);
    }
  });

  it("builds a profile with the starter style, no facts, and s- ids at one use", () => {
    const profile = starterProfile("  Asha  ");
    expect(profile.name).toBe("Asha");
    expect(profile.facts).toEqual([]);
    expect(profile.style).toBe(STARTER_STYLE);
    expect(profile.phrases).toHaveLength(12);
    expect(profile.phrases.map((phrase) => phrase.text)).toEqual(STARTER_PHRASES);
    for (const phrase of profile.phrases) {
      expect(phrase.id).toMatch(/^s-[a-z0-9-]+$/);
      expect(phrase.uses).toBe(1);
    }
    expect(starterProfile().name).toBe("");
  });
});
