import { describe, expect, it } from "vitest";
import type { Profile } from "@/lib/contract";
import { initialState, reducer } from "@/lib/session/reducer";

const profile: Profile = {
  name: "Meera",
  facts: ["Has a granddaughter called Anu"],
  style: "short, dry humour",
  phrases: [{ id: "p-yes-i-d-love-to", text: "Yes, I'd love to.", uses: 2 }],
};

describe("reducer", () => {
  it("partner/final appends a partner turn and clears interim", () => {
    let s = initialState(profile);
    s = reducer(s, { type: "partner/interim", text: "Coming Sat" });
    s = reducer(s, { type: "partner/final", text: "Coming Saturday?", at: 1000 });

    expect(s.turns.at(-1)).toEqual({ who: "partner", text: "Coming Saturday?", at: 1000 });
    expect(s.partnerInterim).toBe("");
  });

  it("partner/final clears recalled phrases", () => {
    let s = initialState(profile);
    s = reducer(s, { type: "recall/set", phrases: ["Yes, I'd love to."] });
    expect(s.recalled).toEqual(["Yes, I'd love to."]);

    s = reducer(s, { type: "partner/final", text: "Coming Saturday?", at: 1000 });
    expect(s.recalled).toEqual([]);
  });

  it("typed/set with countsAsKey increments keysPressed", () => {
    let s = initialState(profile);
    s = reducer(s, { type: "typed/set", text: "y", countsAsKey: true });
    s = reducer(s, { type: "typed/set", text: "y i", countsAsKey: true });
    expect(s.keysPressed).toBe(2);
    expect(s.typed).toBe("y i");

    s = reducer(s, { type: "typed/set", text: "y i l", countsAsKey: false });
    expect(s.keysPressed).toBe(2);
    expect(s.typed).toBe("y i l");
  });

  it("user/spoke appends a user turn, clears typed, keysPressed and candidates, adds the phrase to the profile", () => {
    let s = initialState(profile);
    s = reducer(s, { type: "typed/set", text: "y i l", countsAsKey: true });
    s = reducer(s, { type: "candidates/set", list: ["Yes, I'd love to.", "Yes, why not?"], source: "live" });
    s = reducer(s, { type: "user/spoke", text: "Yes, I'd love to.", at: 2000 });

    expect(s.turns.at(-1)).toEqual({ who: "user", text: "Yes, I'd love to.", at: 2000 });
    expect(s.typed).toBe("");
    expect(s.keysPressed).toBe(0);
    expect(s.candidates).toEqual([]);
    expect(s.candidateSource).toBe("none");

    const phrase = s.profile.phrases.find((p) => p.text === "Yes, I'd love to.");
    expect(phrase?.uses).toBe(3);
    expect(s.profile.phrases.filter((p) => p.text === "Yes, I'd love to.")).toHaveLength(1);

    // A new phrase joins the bank with uses: 1, and speaking it again makes it 2.
    s = reducer(s, { type: "user/spoke", text: "Yes, why not?", at: 3000 });
    expect(s.profile.phrases.find((p) => p.text === "Yes, why not?")).toMatchObject({ uses: 1 });
    s = reducer(s, { type: "user/spoke", text: "Yes, why not?", at: 4000 });
    const matches = s.profile.phrases.filter((p) => p.text === "Yes, why not?");
    expect(matches).toHaveLength(1);
    expect(matches[0].uses).toBe(2);
  });

  it("user/spoke adds keysSaved to savedTotal and sets lastSaved", () => {
    let s = initialState(profile);
    s = reducer(s, { type: "user/spoke", text: "Yes, I'd love to.", at: 2000 });

    // No keys pressed: all 14 non-space characters of the reply are saved.
    expect(s.lastSaved).toBe(14);
    expect(s.savedTotal).toBe(14);

    // "Yes, why not?" has 11 non-space characters.
    s = reducer(s, { type: "user/spoke", text: "Yes, why not?", at: 3000 });
    expect(s.lastSaved).toBe(11);
    expect(s.savedTotal).toBe(25);
  });

  it("candidate/at sets one slot without disturbing the others", () => {
    let s = initialState(profile);
    s = reducer(s, { type: "candidates/set", list: ["one", "two", "three", "four", "five"], source: "live" });
    s = reducer(s, { type: "candidate/at", index: 2, text: "THREE" });
    expect(s.candidates).toEqual(["one", "two", "THREE", "four", "five"]);
  });

  it("user/quick appends the user turn only", () => {
    let s = initialState(profile);
    s = reducer(s, { type: "partner/final", text: "Are you coming?", at: 1000 });
    s = reducer(s, { type: "typed/set", text: "y", countsAsKey: true });
    s = reducer(s, { type: "candidates/set", list: ["Yes, I'd love to."], source: "live" });
    const before = s.profile.phrases;

    s = reducer(s, { type: "user/quick", text: "One moment, I'm answering.", at: 2000 });

    expect(s.turns.at(-1)).toEqual({
      who: "user",
      text: "One moment, I'm answering.",
      at: 2000,
    });
    expect(s.typed).toBe("y");
    expect(s.keysPressed).toBe(1);
    expect(s.candidates).toEqual(["Yes, I'd love to."]);
    expect(s.candidateSource).toBe("live");
    expect(s.profile.phrases).toBe(before);
    expect(s.savedTotal).toBe(0);
    expect(s.lastSaved).toBe(0);
  });

  it("other actions update their slice of state", () => {
    let s = initialState(profile);
    s = reducer(s, { type: "status/set", status: "loading" });
    expect(s.status).toBe("loading");
    s = reducer(s, { type: "recall/set", phrases: ["a", "b"] });
    expect(s.recalled).toEqual(["a", "b"]);
    s = reducer(s, { type: "candidates/set", list: ["x"], source: "fallback" });
    expect(s.candidateSource).toBe("fallback");
    const other = { ...profile, name: "Someone" };
    s = reducer(s, { type: "profile/set", profile: other });
    expect(s.profile).toEqual(other);
    s = reducer(s, { type: "partner/interim", text: "Hel" });
    expect(s.partnerInterim).toBe("Hel");
  });
});
