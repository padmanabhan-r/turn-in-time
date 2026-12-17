// Calls to the Fireworks inference API, used only by the server routes. The
// API key is read here and never leaves the server. Replies stream as text
// deltas; reasoning is off so a small token budget comes back as text. The
// reranker ranks the user's own phrases once per partner turn.

const ENDPOINT = "https://api.fireworks.ai/inference/v1/chat/completions";
const RERANK_ENDPOINT = "https://api.fireworks.ai/inference/v1/rerank";

export const REPLY_MODEL = "accounts/fireworks/routers/deepseek-v4p1-flash-1017-ultrafast";
export const RERANK_MODEL = "fireworks/qwen3-reranker-8b";

export class FireworksError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "FireworksError";
    this.status = status;
  }
}

export type ChatMessage = { role: "system" | "user" | "assistant"; content: string };

export type ChatStreamOptions = {
  model: string;
  maxTokens: number;
  signal: AbortSignal;
  temperature?: number;
};

export async function* chatStream(
  messages: ChatMessage[],
  opts: ChatStreamOptions,
): AsyncGenerator<string> {
  const key = process.env.FIREWORKS_API_KEY;
  if (!key) {
    throw new FireworksError("FIREWORKS_API_KEY is not set on the server", 500);
  }

  const response = await fetch(ENDPOINT, {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: opts.model,
      messages,
      max_tokens: opts.maxTokens,
      temperature: opts.temperature ?? 0.4,
      reasoning_effort: "none",
      stream: true,
    }),
    signal: opts.signal,
  });

  if (!response.ok || !response.body) {
    const detail = await response.text().catch(() => "");
    throw new FireworksError(
      detail.slice(0, 200) || `HTTP ${response.status}`,
      response.status,
    );
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      let newline = buffer.indexOf("\n");
      while (newline >= 0) {
        const raw = buffer.slice(0, newline).trim();
        buffer = buffer.slice(newline + 1);
        newline = buffer.indexOf("\n");
        if (!raw.startsWith("data:")) continue;
        const payload = raw.slice(5).trim();
        if (payload === "[DONE]") return;
        try {
          const parsed = JSON.parse(payload) as {
            choices?: { delta?: { content?: string | null } }[];
          };
          const delta = parsed.choices?.[0]?.delta?.content;
          if (delta) yield delta;
        } catch {
          // keep-alive or partial frame: the next read completes it
        }
      }
    }
  } finally {
    void reader.cancel().catch(() => {});
  }
}

type RerankEntry = { index?: unknown; relevance_score?: unknown; score?: unknown };

function parseRerankEntries(body: unknown): RerankEntry[] {
  if (typeof body !== "object" || body === null) return [];
  const record = body as { results?: unknown; data?: unknown };
  const entries = Array.isArray(record.results)
    ? record.results
    : Array.isArray(record.data)
      ? record.data
      : [];
  return entries.filter(
    (entry): entry is RerankEntry =>
      typeof entry === "object" && entry !== null && typeof (entry as RerankEntry).index === "number",
  );
}

export async function rerank(
  query: string,
  documents: string[],
  topN: number,
): Promise<{ index: number; score: number }[]> {
  if (documents.length === 0) return [];

  const key = process.env.FIREWORKS_API_KEY;
  if (!key) {
    throw new FireworksError("FIREWORKS_API_KEY is not set on the server", 500);
  }

  const response = await fetch(RERANK_ENDPOINT, {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: RERANK_MODEL,
      query,
      documents,
      top_n: topN,
    }),
  });

  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    throw new FireworksError(
      detail.slice(0, 200) || `HTTP ${response.status}`,
      response.status,
    );
  }

  const body = await response.json().catch(() => null);
  return parseRerankEntries(body)
    .map((entry) => ({
      index: entry.index as number,
      score: typeof entry.relevance_score === "number" ? entry.relevance_score : (entry.score as number),
    }))
    .filter((entry) => entry.index >= 0 && entry.index < documents.length)
    .sort((a, b) => b.score - a.score)
    .slice(0, topN);
}
