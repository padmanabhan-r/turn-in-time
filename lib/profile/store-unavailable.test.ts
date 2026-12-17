import { describe, expect, it } from "vitest";
import { DEMO_PROFILE, loadProfile, saveProfile } from "@/lib/profile/store";

// No idb-keyval mock here: jsdom has no indexedDB, like a private window.
describe("profile store without IndexedDB", () => {
  it("loadProfile returns the demo with persisted false and saveProfile does not throw", async () => {
    const result = await loadProfile();
    expect(result).toEqual({ profile: DEMO_PROFILE, persisted: false });
    await expect(saveProfile(DEMO_PROFILE)).resolves.toBeUndefined();
  });
});
