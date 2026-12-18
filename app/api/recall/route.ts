import type { RecallRequest, RecallResponse } from "@/lib/contract";
import { rerank } from "@/lib/fireworks";
import { allow, visitorOf } from "@/lib/guard/rate-limit";

// Reranks the user's own phrases against the moment of the conversation: the
// partner's line plus the last two turns. Called once per partner turn, never
// per keystroke. A failure answers 502 so the client can quietly keep
// whatever it already recalled.

const MAX_IDS = 8;

// Input caps: anything larger is refused with 400 before it reaches the model.
const MAX_PHRASES = 300;
const MAX_ITEM_CHARS = 300;
const MAX_RECENT = 10;

function isRecallRequest(value: unknown): value is RecallRequest {
  if (typeof value !== "object" || value === null) return false;
  const v = value as Partial<RecallRequest>;
  if (typeof v.partner !== "string" || !Array.isArray(v.recent)) return false;
  if (v.recent.length > MAX_RECENT) return false;
  if (!Array.isArray(v.phrases) || v.phrases.length > MAX_PHRASES) return false;
  return v.phrases.every(
    (phrase) =>
      typeof phrase === "object" &&
      phrase !== null &&
      typeof (phrase as { id?: unknown }).id === "string" &&
      typeof (phrase as { text?: unknown }).text === "string" &&
      (phrase as { id: string }).id.length <= MAX_ITEM_CHARS &&
      (phrase as { text: string }).text.length <= MAX_ITEM_CHARS,
  );
}

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as unknown;
  if (!isRecallRequest(body)) {
    return Response.json({ error: "bad_request" }, { status: 400 });
  }

  if (!allow(visitorOf(request), Date.now())) {
    return Response.json({ error: "rate_limited" }, { status: 429 });
  }

  const phrases = body.phrases
    .map((phrase) => ({ id: phrase.id, text: phrase.text.trim() }))
    .filter((phrase) => phrase.id !== "" && phrase.text !== "");

  if (phrases.length === 0) {
    return Response.json({ ids: [] } satisfies RecallResponse);
  }

  try {
    const recent = body.recent.slice(-2).map((turn) => turn.text);
    const query = [body.partner, ...recent].filter(Boolean).join("\n");
    const ranked = await rerank(query, phrases.map((phrase) => phrase.text), MAX_IDS);
    const seen = new Set<string>();
    const ids: string[] = [];
    for (const entry of ranked) {
      const id = phrases[entry.index]?.id;
      if (!id || seen.has(id)) continue;
      seen.add(id);
      ids.push(id);
      if (ids.length >= MAX_IDS) break;
    }
    return Response.json({ ids } satisfies RecallResponse);
  } catch {
    return Response.json({ error: "upstream" }, { status: 502 });
  }
}
