import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { chatStream, FireworksError, REPLY_MODEL } from "@/lib/fireworks";

const encoder = new TextEncoder();

function sseResponse(chunks: string[], status = 200): Response {
  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      for (const chunk of chunks) controller.enqueue(encoder.encode(chunk));
      controller.close();
    },
  });
  return new Response(stream, { status });
}

function event(delta: { content?: string; reasoning?: string }): string {
  return `data: ${JSON.stringify({ choices: [{ delta }] })}\n\n`;
}

const fetchMock = vi.fn();

beforeEach(() => {
  process.env.FIREWORKS_API_KEY = "test-key";
});

afterEach(() => {
  vi.unstubAllGlobals();
  fetchMock.mockReset();
});

describe("chatStream", () => {
  it("yields text deltas in order, ignoring reasoning and [DONE]", async () => {
    fetchMock.mockResolvedValue(
      sseResponse([
        event({ reasoning: "thinking" }),
        event({ content: "Yes, I'd lo" }),
        event({ content: "ve to.\n" }),
        "data: [DONE]\n\n",
      ]),
    );
    vi.stubGlobal("fetch", fetchMock);

    const deltas: string[] = [];
    for await (const delta of chatStream([{ role: "user", content: "hi" }], {
      model: REPLY_MODEL,
      maxTokens: 200,
      signal: new AbortController().signal,
    })) {
      deltas.push(delta);
    }

    expect(deltas).toEqual(["Yes, I'd lo", "ve to.\n"]);
    const [, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    const body = JSON.parse(String(init.body)) as {
      model: string;
      max_tokens: number;
      reasoning_effort: string;
      stream: boolean;
    };
    expect(body.model).toBe(REPLY_MODEL);
    expect(body.max_tokens).toBe(200);
    expect(body.reasoning_effort).toBe("none");
    expect(body.stream).toBe(true);
  });

  it("throws FireworksError with the HTTP status on failure", async () => {
    fetchMock.mockResolvedValue(new Response("rate limited", { status: 429 }));
    vi.stubGlobal("fetch", fetchMock);

    const stream = chatStream([{ role: "user", content: "hi" }], {
      model: REPLY_MODEL,
      maxTokens: 200,
      signal: new AbortController().signal,
    });

    await expect(stream.next()).rejects.toThrowError(FireworksError);
    try {
      await stream.next();
    } catch (error) {
      expect((error as FireworksError).status).toBe(429);
    }
  });

  it("throws before any request when the key is missing", async () => {
    const previous = process.env.FIREWORKS_API_KEY;
    delete process.env.FIREWORKS_API_KEY;
    vi.stubGlobal("fetch", fetchMock);

    const stream = chatStream([{ role: "user", content: "hi" }], {
      model: REPLY_MODEL,
      maxTokens: 200,
      signal: new AbortController().signal,
    });
    await expect(stream.next()).rejects.toThrowError(FireworksError);
    expect(fetchMock).not.toHaveBeenCalled();

    if (previous) process.env.FIREWORKS_API_KEY = previous;
  });
});
