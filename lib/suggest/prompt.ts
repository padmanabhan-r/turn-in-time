import type { SuggestRequest } from "@/lib/contract";

// Builds the messages for a reply suggestion. The typed string is the user's
// whole effort for this turn: each single letter is the first letter of a
// word in their reply, in order, and a longer token is a whole word they
// want used. The model returns five candidate replies, one per line.

export function buildMessages(req: SuggestRequest): { role: "system" | "user"; content: string }[] {
  const system = [
    "The user speaks through a typing device and can type only a few keys.",
    "The \"Typed\" line holds the start of their reply: each single letter is the first letter of a word in the reply, in order, and a longer token is a whole word they chose.",
    "The partner's line is what they are answering.",
    "Write exactly five different replies for the user to say, one per line,",
    "no numbering, no quotes, no extra words before or after.",
    "Each reply must begin with words whose first letters match the typed letters in order, and use each typed whole word exactly.",
    "Every reply must be a natural, grammatical sentence that a person would really say; never change, misspell or invent a word to fit the letters, and when a word does not fit, pick a different real word that starts with that letter.",
    "Write in the user's own voice and phrasing as the profile and their past phrases describe; use the facts about them where they fit.",
    "When one of the user's past phrases answers the partner, reuse it word for word.",
    "Keep each reply short enough to say in one breath.",
  ].join(" ");

  const sections: string[] = [];

  if (req.partner.trim()) {
    sections.push(`Partner said: ${req.partner.trim()}`);
  }

  sections.push(`Typed: ${req.typed}`);

  if (req.profile.name.trim()) {
    sections.push(`The user's name: ${req.profile.name.trim()}`);
  }
  const facts = req.profile.facts.filter((fact) => fact.trim() !== "");
  if (facts.length > 0) {
    sections.push(`Facts about the user:\n${facts.map((fact) => `- ${fact}`).join("\n")}`);
  }
  if (req.profile.style.trim()) {
    sections.push(`How the user talks: ${req.profile.style.trim()}`);
  }

  if (req.recalled.length > 0) {
    sections.push(
      `Phrases the user has said before, closest to this moment first:\n${req.recalled
        .map((phrase) => `- ${phrase}`)
        .join("\n")}`,
    );
  }

  if (req.recent.length > 0) {
    sections.push(
      `Recent conversation, oldest first:\n${req.recent
        .map((turn) => `- ${turn.who === "partner" ? "Partner" : "User"}: ${turn.text}`)
        .join("\n")}`,
    );
  }

  return [
    { role: "system", content: system },
    { role: "user", content: sections.join("\n\n") },
  ];
}
