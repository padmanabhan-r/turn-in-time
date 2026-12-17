// Keys saved for one spoken reply: every non-space character of the reply
// (spaces are free on any keyboard) minus the keys the user actually pressed
// for it, never below zero.

export function keysSaved(reply: string, keysPressed: number): number {
  const letters = reply.replace(/\s/g, "").length;
  return Math.max(0, letters - keysPressed);
}
