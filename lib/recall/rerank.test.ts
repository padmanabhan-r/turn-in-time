import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FireworksError, rerank, RERANK_MODEL } from "@/lib/fireworks";

const fetchMock = vi.fn();

beforeEach(() => {
  process.env.FIREWORKS_API_KEY = "test-key";
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("rerank", () => {
  it("posts the query and documents and returns best first, capped at topN", async () => {
    fetchMock.mockResolvedValue(
      Response.json({
        results: [
          { index: 1, relevance_score: 0.2 },
          { index: 3, relevance_score: 0.9 },
          { index: 0, relevance_score: 0.5 },
        ],
      }),
    );

    const ranked = await rerank("dinner?", ["a", "b", "c", "d"], 2);

    expect(ranked).toEqual([
      { index: 3, score: 0.9 },
      { index: 0, score: 0.5 },
    ]);

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("https://api.fireworks.ai/inference/v1/rerank");
    const body = JSON.parse(String(init.body)) as {
      model: string;
      query: string;
      documents: string[];
      top_n: number;
    };
    expect(body.model).toBe(RERANK_MODEL);
    expect(body.query).toBe("dinner?");
    expect(body.documents).toEqual(["a", "b", "c", "d"]);
    expect(body.top_n).toBe(2);
  });

  it("accepts a `data` array shape and a plain `score` field", async () => {
    fetchMock.mockResolvedValue(
      Response.json({ data: [{ index: 0, score: 0.7 }, { index: 2, score: 0.1 }] }),
    );
    expect(await rerank("q", ["a", "b", "c"], 5)).toEqual([
      { index: 0, score: 0.7 },
      { index: 2, score: 0.1 },
    ]);
  });

  it("throws FireworksError with the status on failure", async () => {
    fetchMock.mockResolvedValue(new Response("boom", { status: 503 }));
    await expect(rerank("q", ["a"], 1)).rejects.toThrowError(FireworksError);
  });

  it("returns nothing for an empty document list without calling the model", async () => {
    expect(await rerank("q", [], 8)).toEqual([]);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
