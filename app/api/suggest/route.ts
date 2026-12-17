import { chatStream, FireworksError, REPLY_MODEL } from "@/lib/fireworks";
import type { SuggestEvent, SuggestRequest } from "@/lib/contract";
import { allow } from "@/lib/guard/rate-limit";
import { cleanReply, lineSplitter } from "@/lib/suggest/parse";
import { buildMessages } from "@/lib/suggest/prompt";

// Streams five suggested replies as NDJSON events: a candidate line each time
// one completes on the model stream, then a done event — or a single error
// event when the upstream call fails or the model returns nothing usable.

const MAX_CANDIDATES = 5;
const MAX_TOKENS = 200;

type ErrorCode = Extract<SuggestEvent, { type: "error" }>["code"];

function isSuggestRequest(value: unknown): value is SuggestRequest {
  if (typeof value !== "object" || value === null) return false;
  const v = value as Partial<SuggestRequest>;
  if (typeof v.typed !== "string" || typeof v.partner !== "string") return false;
  if (!Array.isArray(v.recent) || !Array.isArray(v.recalled)) return false;
  if (!v.recalled.every((phrase) => typeof phrase === "string")) return false;
  if (typeof v.profile !== "object" || v.profile === null) return false;
  const profile = v.profile as Partial<SuggestRequest["profile"]>;
  return (
    typeof profile.name === "string" &&
    Array.isArray(profile.facts) &&
    typeof profile.style === "string"
  );
}

function mapError(error: unknown): ErrorCode {
  if (error instanceof FireworksError) {
    if (error.status === 429) return "rate_limited";
    if (error.status === 402 || /insufficient|credit|balance/i.test(error.message)) {
      return "no_credit";
    }
    if (error.status === 408 || error.status === 504) return "timeout";
  }
  if ((error as { name?: string })?.name === "TimeoutError") return "timeout";
  return "upstream";
}

// A visitor is the first forwarded address, else the same-origin caller.
function visitorOf(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  return forwarded?.split(",")[0]?.trim() || "local";
}

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as unknown;
  if (!isSuggestRequest(body)) {
    return Response.json({ error: "bad_request" }, { status: 400 });
  }

  const encoder = new TextEncoder();
  const rateLimited = () =>
    new Response(`${JSON.stringify({ type: "error", code: "rate_limited" } satisfies SuggestEvent)}\n`, {
      headers: {
        "Content-Type": "application/x-ndjson; charset=utf-8",
        "Cache-Control": "no-store",
      },
    });

  if (!allow(visitorOf(request), Date.now())) return rateLimited();
  const started = Date.now();

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (event: SuggestEvent) => {
        controller.enqueue(encoder.encode(`${JSON.stringify(event)}\n`));
      };
      try {
        const splitter = lineSplitter();
        const seen = new Set<string>();
        let count = 0;

        const accept = (line: string) => {
          if (count >= MAX_CANDIDATES) return;
          const reply = cleanReply(line);
          if (!reply) return;
          const key = reply.toLowerCase();
          if (seen.has(key)) return;
          seen.add(key);
          send({ type: "candidate", index: count as 0 | 1 | 2 | 3 | 4, text: reply });
          count += 1;
        };

        for await (const delta of chatStream(buildMessages(body), {
          model: REPLY_MODEL,
          maxTokens: MAX_TOKENS,
          signal: request.signal,
        })) {
          for (const line of splitter(delta)) accept(line);
          if (count >= MAX_CANDIDATES) break;
        }
        if (count < MAX_CANDIDATES) {
          for (const line of splitter("\n")) accept(line);
        }

        if (count > 0) {
          send({ type: "done", ms: Date.now() - started, source: "live" });
        } else {
          send({ type: "error", code: "upstream" });
        }
      } catch (error) {
        try {
          send({ type: "error", code: mapError(error) });
        } catch {
          // the client is already gone
        }
      } finally {
        try {
          controller.close();
        } catch {
          // already closed
        }
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "application/x-ndjson; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}
