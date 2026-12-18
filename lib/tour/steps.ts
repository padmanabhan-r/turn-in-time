// The guided tour's five steps and its storage key. The sentences are the
// ones written in the design brief, word for word.

export const TOUR_KEY = "tit:tour:v1";
export const TOUR_GROUP_ID = "tour";

export const TOUR_STEPS = [
  {
    target: "band",
    text: "This is your partner's side. Press Listen and their words appear here, large enough to read across the table.",
  },
  {
    target: "typed",
    text: "Type the first letter of each word you mean. Y I L can become “Yes, I'd love to.” Whole words work too: Space, a word, Space adds one.",
  },
  {
    target: "replies",
    text: "Five full replies, in your own phrasing. The copper letters show why each one fits. Tap one, or press 1 to 5.",
  },
  {
    target: "quick",
    text: "Need a moment? These hold your turn without typing a thing.",
  },
  {
    target: "speak",
    text: "Speak says the top reply aloud. Nothing is ever spoken until you choose. Ready to try it?",
  },
] as const;

export type TourTarget = (typeof TOUR_STEPS)[number]["target"];

// Step 1 names the partner when there is a name (Sam in the demo, or the
// name the user gave); otherwise it says "your partner".
export function tourStepText(index: number, partnerName: string): string {
  if (index === 0 && partnerName) {
    return `This is ${partnerName}'s side. Press Listen and their words appear here, large enough to read across the table.`;
  }
  return TOUR_STEPS[index]?.text ?? "";
}
