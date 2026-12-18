import { describe, expect, it, vi } from "vitest";
import type { SuggestRequest } from "@/lib/contract";

const { chatStreamMock } = vi.hoisted(() => ({ chatStreamMock: vi.fn() }));

vi.mock("@/lib/fireworks", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/fireworks")>();
  return { ...actual, chatStream: chatStreamMock };
});

import { POST } from "@/app/api/suggest/route";
import type { SuggestEvent } from "@/lib/contract";

function* yieldAll(deltas: string[]) {
  for (const delta of deltas) yield delta;
}

const validRequest: SuggestRequest = {
  typed: "y i l",
  partner: "Are you coming to dinner Saturday?",
  recent: [],
  profile: { name: "Meera", facts: [], style: "short" },
  recalled: [],
};

async function post(body: unknown): Promise<{ status: number; events: SuggestEvent[] }> {
  const response = await POST(new Request("http://local/api/suggest", {
    method: "POST",
    body: JSON.stringify(body),
  }));
  const text = await response.text();
  const events = text
    .split("\n")
    .filter((line) => line.trim() !== "")
    .map((line) => JSON.parse(line) as SuggestEvent);
  return { status: response.status, events };
}

describe("POST /api/suggest", () => {
  it("emits at most five candidates and skips duplicates case-insensitively", async () => {
    chatStreamMock.mockImplementationOnce(() =>
      yieldAll([
        "1. Yes, I'd love to.\n",
        "Yes, why not?\n",
        "3) YES, WHY NOT?\n",
        "- Count me in.\n",
        '"Let me check and get back to you."\n',
        "Sorry, I can't make it.\n",
        "Another one that should be cut.\n",
      ]),
    );

    const { status, events } = await post(validRequest);

    expect(status).toBe(200);
    const candidates = events.filter((event) => event.type === "candidate");
    expect(candidates.map((event) => (event as { text: string }).text)).toEqual([
      "Yes, I'd love to.",
      "Yes, why not?",
      "Count me in.",
      "Let me check and get back to you.",
      "Sorry, I can't make it.",
    ]);
    expect(candidates.map((event) => (event as { index: number }).index)).toEqual([0, 1, 2, 3, 4]);
    expect(events.at(-1)).toMatchObject({ type: "done" });
    // Once five are collected the upstream stream is not read further.
    const yielded = chatStreamMock.mock.results[0]?.value as Generator<string>;
    expect((yielded.next() as { done: boolean }).done).toBe(true);
  });

  it("maps upstream failures to error events", async () => {
    const { FireworksError } = await import("@/lib/fireworks");
    chatStreamMock.mockImplementationOnce(() => {
      throw new FireworksError("rate limited", 429);
    });

    const { events } = await post(validRequest);
    expect(events).toEqual([{ type: "error", code: "rate_limited" }]);
  });

  it("rejects a malformed body with 400", async () => {
    const { status } = await post({ typed: 42 });
    expect(status).toBe(400);
  });

  it("rejects oversized inputs with 400", async () => {
    const long = "a".repeat(301);
    const cases = [
      { ...validRequest, typed: "a".repeat(201) },
      { ...validRequest, profile: { ...validRequest.profile, facts: Array.from({ length: 21 }, () => "fact") } },
      { ...validRequest, profile: { ...validRequest.profile, facts: [long] } },
      { ...validRequest, recalled: Array.from({ length: 21 }, () => "phrase") },
      { ...validRequest, recalled: [long] },
      { ...validRequest, recent: Array.from({ length: 11 }, () => ({ who: "partner", text: "Hi.", at: 1 })) },
    ];
    for (const body of cases) {
      const { status } = await post(body);
      expect(status).toBe(400);
    }
    expect(chatStreamMock).not.toHaveBeenCalled();
  });
});

describe("POST /api/suggest rate limit", () => {
  it("the 31st call in 10 s from one visitor gets rate_limited, not an exception", async () => {
    chatStreamMock.mockImplementation(() =>
      yieldAll(["Yes, I'd love to.\n"]),
    );

    const request = () =>
      new Request("http://local/api/suggest", {
        method: "POST",
        headers: { "x-forwarded-for": "203.0.113.9, 10.0.0.1" },
        body: JSON.stringify(validRequest),
      });

    for (let i = 0; i < 30; i++) {
      const { status } = await POST(request());
      expect(status).toBe(200);
    }

    const response = await POST(request());
    expect(response.status).toBe(200);
    const text = await response.text();
    const events = text
      .split("\n")
      .filter((line) => line.trim() !== "")
      .map((line) => JSON.parse(line) as SuggestEvent);
    expect(events).toEqual([{ type: "error", code: "rate_limited" }]);
    expect(chatStreamMock).toHaveBeenCalledTimes(30);
  });
});
