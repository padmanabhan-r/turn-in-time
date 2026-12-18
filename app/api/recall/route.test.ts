import { beforeEach, describe, expect, it, vi } from "vitest";
import type { RecallRequest } from "@/lib/contract";

const { rerankMock } = vi.hoisted(() => ({ rerankMock: vi.fn() }));

vi.mock("@/lib/fireworks", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/fireworks")>();
  return { ...actual, rerank: rerankMock };
});

import { POST } from "@/app/api/recall/route";

const phrases = Array.from({ length: 10 }, (_, i) => ({
  id: `p-${i}`,
  text: `Phrase number ${i}.`,
}));

const request: RecallRequest = {
  partner: "Are you coming to dinner Saturday?",
  recent: [
    { who: "partner", text: "We could also do Sunday.", at: 1 },
    { who: "user", text: "Saturday is better.", at: 2 },
    { who: "partner", text: "Are you coming to dinner Saturday?", at: 3 },
  ],
  phrases,
};

async function post(body: unknown) {
  const response = await POST(
    new Request("http://local/api/recall", { method: "POST", body: JSON.stringify(body) }),
  );
  return { status: response.status, body: (await response.json()) as { ids?: string[] } };
}

beforeEach(() => {
  rerankMock.mockReset();
});

describe("POST /api/recall", () => {
  it("returns at most 8 ids, best first, only ids it was given", async () => {
    rerankMock.mockResolvedValue([
      { index: 7, score: 0.99 },
      { index: 2, score: 0.95 },
      { index: 99, score: 0.9 }, // out of range: never returned
      { index: 2, score: 0.88 }, // duplicate: dropped
      { index: 4, score: 0.8 },
      { index: 1, score: 0.7 },
      { index: 6, score: 0.6 },
      { index: 0, score: 0.5 },
      { index: 3, score: 0.4 },
      { index: 5, score: 0.3 },
      { index: 8, score: 0.2 },
      { index: 9, score: 0.1 },
    ]);

    const { status, body } = await post(request);

    expect(status).toBe(200);
    expect(body.ids).toEqual(["p-7", "p-2", "p-4", "p-1", "p-6", "p-0", "p-3", "p-5"]);
    expect(rerankMock).toHaveBeenCalledTimes(1);
    const [query, docs, topN] = rerankMock.mock.calls[0] as [string, string[], number];
    expect(query).toContain("Are you coming to dinner Saturday?");
    expect(query).toContain("Saturday is better.");
    expect(query).not.toContain("We could also do Sunday."); // only the last two turns
    expect(docs).toEqual(phrases.map((phrase) => phrase.text));
    expect(topN).toBe(8);
  });

  it("with no phrases returns { ids: [] } without calling the model", async () => {
    const { status, body } = await post({ ...request, phrases: [] });
    expect(status).toBe(200);
    expect(body.ids).toEqual([]);
    expect(rerankMock).not.toHaveBeenCalled();
  });

  it("an upstream failure answers 502 and the hook treats it as a quiet miss", async () => {
    rerankMock.mockRejectedValue(new Error("upstream down"));
    const { status } = await post(request);
    expect(status).toBe(502);
  });

  it("rejects a malformed body with 400", async () => {
    const { status } = await post({ partner: 42 });
    expect(status).toBe(400);
  });

  it("an unreadable recent entry answers 502 instead of throwing", async () => {
    const { status } = await post({ ...request, recent: [null] });
    expect(status).toBe(502);
    expect(rerankMock).not.toHaveBeenCalled();
  });

  it("rejects oversized inputs with 400", async () => {
    const long = "a".repeat(301);
    expect((await post({ ...request, phrases: Array.from({ length: 301 }, (_, i) => ({ id: `p-${i}`, text: "Hi." })) })).status).toBe(400);
    expect((await post({ ...request, phrases: [{ id: "p-0", text: long }] })).status).toBe(400);
    expect((await post({ ...request, recent: Array.from({ length: 11 }, () => ({ who: "partner", text: "Hi.", at: 1 })) })).status).toBe(400);
    expect(rerankMock).not.toHaveBeenCalled();
  });

  it("rate limits one visitor to 30 calls in 10 s", async () => {
    rerankMock.mockResolvedValue([]);
    const call = () =>
      POST(
        new Request("http://local/api/recall", {
          method: "POST",
          headers: { "x-forwarded-for": "198.51.100.7, 10.0.0.1" },
          body: JSON.stringify(request),
        }),
      );

    for (let i = 0; i < 30; i++) {
      expect((await call()).status).toBe(200);
    }
    expect((await call()).status).toBe(429);
  });
});
