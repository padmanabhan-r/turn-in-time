import { get } from "idb-keyval";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Profile } from "@/lib/contract";
import { DEMO_PROFILE } from "@/lib/profile/demo-persona";
import { starterProfile } from "@/lib/profile/starter";
import {
  exportProfile,
  ImportError,
  importProfile,
  loadProfile,
  saveProfile,
} from "@/lib/profile/store";

const { backing } = vi.hoisted(() => ({ backing: new Map<string, unknown>() }));

vi.mock("idb-keyval", () => ({
  get: vi.fn(async (key: string) => backing.get(key)),
  set: vi.fn(async (key: string, value: unknown) => {
    backing.set(key, value);
  }),
}));

const custom: Profile = {
  name: "Someone",
  facts: ["Likes tea"],
  style: "brief",
  phrases: [{ id: "p-hello", text: "Hello there.", uses: 3 }],
};

function jsonFile(content: string): File {
  return new File([content], "profile.json", { type: "application/json" });
}

beforeEach(() => {
  backing.clear();
  vi.mocked(get).mockImplementation(async (key) => backing.get(key as string));
});

describe("profile store", () => {
  it("with nothing saved, loads the starter profile and reports isNew", async () => {
    const { profile, persisted, isNew } = await loadProfile();
    expect(profile).toEqual(starterProfile());
    expect(profile.name).toBe("");
    expect(persisted).toBe(true);
    expect(isNew).toBe(true);
    const demoTexts = new Set([
      ...DEMO_PROFILE.facts,
      ...DEMO_PROFILE.phrases.map((phrase) => phrase.text),
    ]);
    for (const fact of profile.facts) expect(demoTexts.has(fact)).toBe(false);
    for (const phrase of profile.phrases) expect(demoTexts.has(phrase.text)).toBe(false);
  });

  it("a saved profile loads with isNew false", async () => {
    await saveProfile(custom);
    const { profile, persisted, isNew } = await loadProfile();
    expect(profile).toEqual(custom);
    expect(persisted).toBe(true);
    expect(isNew).toBe(false);
  });

  it("import of invalid JSON throws ImportError and leaves the saved profile unchanged", async () => {
    await saveProfile(custom);

    await expect(importProfile(jsonFile("{ not valid json"))).rejects.toBeInstanceOf(ImportError);

    const { profile } = await loadProfile();
    expect(profile).toEqual(custom);
  });

  it("import of JSON missing phrases throws", async () => {
    const missing = JSON.stringify({ name: "Someone", facts: [], style: "" });
    await expect(importProfile(jsonFile(missing))).rejects.toBeInstanceOf(ImportError);
  });

  it("import of a valid profile returns it", async () => {
    const imported = await importProfile(jsonFile(JSON.stringify(custom)));
    expect(imported).toEqual(custom);
  });

  it("storage that throws gives the starter profile, persisted false, isNew true", async () => {
    vi.mocked(get).mockRejectedValueOnce(new Error("IndexedDB unavailable"));
    const result = await loadProfile();
    expect(result).toEqual({ profile: starterProfile(), persisted: false, isNew: true });
  });

  it("exportProfile returns a JSON blob of the profile", async () => {
    const blob = exportProfile(custom);
    expect(blob.type).toBe("application/json");
    expect(JSON.parse(await blob.text())).toEqual(custom);
  });
});
