import { describe, expect, it } from "vitest";
import { buildMessages } from "@/lib/suggest/prompt";
import type { SuggestRequest } from "@/lib/contract";

const request: SuggestRequest = {
  typed: "y i l",
  partner: "Are you coming to dinner Saturday?",
  recent: [
    { who: "partner", text: "We could also do Sunday.", at: 1 },
    { who: "user", text: "Saturday is better.", at: 2 },
  ],
  profile: {
    name: "Meera",
    facts: ["Granddaughter Anu is learning the violin", "Follows the Kerala Blasters"],
    style: "Short, dry humour, says 'brilliant' a lot",
  },
  recalled: ["Yes, I'd love to.", "Count me in."],
};

describe("buildMessages", () => {
  it("returns a system message then a user message", () => {
    const messages = buildMessages(request);
    expect(messages).toHaveLength(2);
    expect(messages[0].role).toBe("system");
    expect(messages[1].role).toBe("user");
  });

  it("the system prompt sets the task: five replies, one per line, initials explained", () => {
    const system = buildMessages(request)[0].content;
    expect(system).toContain("typing device");
    expect(system).toContain("first letter");
    expect(system).toMatch(/five/i);
    expect(system).toContain("one per line");
    expect(system).toContain("no numbering");
  });

  it("the user message carries the partner line, the typed letters and the profile", () => {
    const user = buildMessages(request)[1].content;
    expect(user).toContain("Are you coming to dinner Saturday?");
    expect(user).toContain("y i l");
    expect(user).toContain("Meera");
    expect(user).toContain("Granddaughter Anu is learning the violin");
    expect(user).toContain("dry humour");
  });

  it("includes recent turns and recalled phrases when present", () => {
    const user = buildMessages(request)[1].content;
    expect(user).toContain("We could also do Sunday.");
    expect(user).toContain("Saturday is better.");
    expect(user).toContain("Yes, I'd love to.");
  });

  it("omits empty sections instead of leaving blank labels", () => {
    const user = buildMessages({
      ...request,
      partner: "",
      recent: [],
      recalled: [],
      profile: { name: "", facts: [], style: "" },
    })[1].content;
    expect(user).not.toContain("Partner said:");
    expect(user).not.toContain("Recent conversation:");
    expect(user).not.toContain("Phrases the user has said before:");
    expect(user).not.toContain("Facts about the user:");
  });
});
