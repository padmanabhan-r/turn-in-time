// The on-screen key strip's letter groups and their fixed ids, shared by the
// key strip and the one-switch scanner.

export type KeyGroupDef = { id: string; label: string; letters: string[] };

export const KEY_GROUPS: KeyGroupDef[] = [
  { id: "keys-af", label: "A–F", letters: ["A", "B", "C", "D", "E", "F"] },
  { id: "keys-gl", label: "G–L", letters: ["G", "H", "I", "J", "K", "L"] },
  { id: "keys-mr", label: "M–R", letters: ["M", "N", "O", "P", "Q", "R"] },
  { id: "keys-sz", label: "S–Z", letters: ["S", "T", "U", "V", "W", "X", "Y", "Z"] },
];

export const SPACE_GROUP_ID = "keys-space";
export const DELETE_GROUP_ID = "keys-delete";
export const REPLIES_GROUP_ID = "replies";
