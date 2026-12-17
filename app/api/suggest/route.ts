import type { SuggestEvent } from "@/lib/contract";

// Mock route for the foundation: streams five fixed replies as NDJSON, 80 ms apart,
// then a done event. The live route replaces this in the suggestions feature.

const MOCK_REPLIES = [
  "Yes, I'd love to.",
  "Yes, why not?",
  "Count me in.",
  "Sorry, I can't make it.",
  "Let me check and get back to you.",
] as const;

const GAP_MS = 80;

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function line(event: SuggestEvent): string {
  return `${JSON.stringify(event)}\n`;
}

export async function POST(request: Request) {
  // Read the body so a malformed request still fails cleanly; the mock ignores its content.
  await request.json().catch(() => null);

  const encoder = new TextEncoder();
  const started = Date.now();

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      for (let i = 0; i < MOCK_REPLIES.length; i++) {
        await sleep(GAP_MS);
        const event: SuggestEvent = {
          type: "candidate",
          index: i as 0 | 1 | 2 | 3 | 4,
          text: MOCK_REPLIES[i],
        };
        controller.enqueue(encoder.encode(line(event)));
      }
      controller.enqueue(encoder.encode(line({ type: "done", ms: Date.now() - started, source: "live" })));
      controller.close();
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "application/x-ndjson; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}
