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
    name: "Helen",
    facts: ["Granddaughter Lily is learning the violin", "Follows the Red Sox"],
    style: "Short, dry humor, says 'wonderful' a lot",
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

  it("asks for natural, grammatical sentences and real words rather than bending words to fit", () => {
    const system = buildMessages(request)[0].content;
    expect(system).toContain("natural, grammatical sentence");
    expect(system).toContain("never change, misspell or invent a word");
    expect(system).toContain("pick a different real word that starts with that letter");
  });

  it("carries a whole typed word and the partner's question in the user message", () => {
    const messages = buildMessages({
      ...request,
      typed: "o c extra",
      partner: "Will you make your lemon rice?",
      recent: [],
      recalled: [],
      profile: {
        name: "",
        facts: [
          "Teaches maths at a school",
          "Loves filter coffee",
          "Makes the family's lemon rice",
        ],
        style: "",
      },
    });
    const system = messages[0].content;
    const user = messages[1].content;
    expect(system).toContain("use each typed whole word exactly");
    expect(system).toContain("natural, grammatical sentence");
    expect(user).toContain("Typed: o c extra");
    expect(user).toContain("Partner said: Will you make your lemon rice?");
    expect(user).toContain("Makes the family's lemon rice");
    expect(user).not.toContain("The user's name:");
  });

  it("the user message carries the partner line, the typed letters and the profile", () => {
    const user = buildMessages(request)[1].content;
    expect(user).toContain("Are you coming to dinner Saturday?");
    expect(user).toContain("y i l");
    expect(user).toContain("Helen");
    expect(user).toContain("Granddaughter Lily is learning the violin");
    expect(user).toContain("dry humor");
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
