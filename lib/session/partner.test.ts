import { beforeEach, describe, expect, it } from "vitest";
import {
  cleanPartnerName,
  PARTNER_KEY,
  partnerDisplayLabel,
  savePartnerName,
} from "@/lib/session/partner";

beforeEach(() => {
  sessionStorage.clear();
});

describe("partner label helpers", () => {
  it("trims and caps the name at 40 characters", () => {
    expect(cleanPartnerName("  Tom  ")).toBe("Tom");
    expect(cleanPartnerName("x".repeat(60))).toHaveLength(40);
    expect(cleanPartnerName(null)).toBe("");
  });

  it("saves a name for the tab and clears it when empty", () => {
    savePartnerName("  Tom  ");
    expect(sessionStorage.getItem(PARTNER_KEY)).toBe("Tom");
    savePartnerName("");
    expect(sessionStorage.getItem(PARTNER_KEY)).toBeNull();
  });

  it("says 'your partner' when no name is set", () => {
    expect(partnerDisplayLabel("")).toBe("your partner");
    expect(partnerDisplayLabel("Tom")).toBe("Tom");
  });
});
