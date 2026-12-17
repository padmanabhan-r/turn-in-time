// Accuracy check for reply suggestions. Reads eval/cases.json, asks the reply
// model for each case twice — with the partner line and without it — and
// reports top-1 and top-5 hit rates and median time to first token.
//
// Usage: npx tsx eval/run.ts
// The key is read from FIREWORKS_API_KEY or .env.local and never printed.

import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { buildMessages } from "../lib/suggest/prompt";
import type { SuggestRequest } from "../lib/contract";

const ENDPOINT = "https://api.fireworks.ai/inference/v1/chat/completions";
const MODEL = "accounts/fireworks/routers/deepseek-v4p1-flash-1017-ultrafast";
const MAX_TOKENS = 200;
const TEMPERATURE = 0.4;

type EvalCase = {
  id: string;
  partner: string;
  typed: string;
  intended: string;
  recent?: SuggestRequest["recent"];
};

const EVAL_PROFILE: SuggestRequest["profile"] = {
  name: "Meera",
  facts: ["Granddaughter Anu is learning the violin", "Follows the Kerala Blasters"],
  style: "Short, dry humour, says 'brilliant' a lot",
};

function loadKey(): string {
  if (process.env.FIREWORKS_API_KEY) return process.env.FIREWORKS_API_KEY.trim();
  const raw = readFileSync(resolve(process.cwd(), ".env.local"), "utf8");
  const match = raw.match(/^FIREWORKS_API_KEY=(.*)$/m);
  if (!match || !match[1].trim()) {
    throw new Error("FIREWORKS_API_KEY is not set in the environment or .env.local");
  }
  return match[1].trim();
}

export function normalise(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, "")
    .replace(/\s+/g, " ")
    .trim();
}

function cleanLine(line: string): string | null {
  let text = line.trim();
  text = text.replace(/^(?:reply\s*\d*\s*:)\s*/i, "");
  text = text.replace(/^(?:\d+[.)]|[-*•])\s*/, "");
  text = text.replace(/^["'“”]+|["'“”]+$/g, "");
  text = text.replace(/^[-*]+\s*/, "");
  text = text.trim();
  return text ? text : null;
}

function median(values: number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0 ? Math.round((sorted[mid - 1] + sorted[mid]) / 2) : sorted[mid];
}

type CallResult = { candidates: string[]; ttftMs: number; error?: string };

async function callModel(
  key: string,
  request: SuggestRequest,
  signal?: AbortSignal,
): Promise<CallResult> {
  const started = Date.now();
  const response = await fetch(ENDPOINT, {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: MODEL,
      messages: buildMessages(request),
      max_tokens: MAX_TOKENS,
      temperature: TEMPERATURE,
      reasoning_effort: "none",
      stream: true,
    }),
    signal,
  });

  if (!response.ok || !response.body) {
    const body = await response.text().catch(() => "");
    return { candidates: [], ttftMs: 0, error: `HTTP ${response.status}: ${body.slice(0, 200)}` };
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let text = "";
  let ttftMs = 0;

  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() ?? "";
    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed.startsWith("data:")) continue;
      const payload = trimmed.slice(5).trim();
      if (payload === "[DONE]") continue;
      try {
        const parsed = JSON.parse(payload) as {
          choices?: { delta?: { content?: string | null } }[];
        };
        const delta = parsed.choices?.[0]?.delta?.content;
        if (delta) {
          if (ttftMs === 0) ttftMs = Date.now() - started;
          text += delta;
        }
      } catch {
        // ignore malformed keep-alive lines
      }
    }
  }

  const seen = new Set<string>();
  const candidates: string[] = [];
  for (const raw of text.split("\n")) {
    const cleaned = cleanLine(raw);
    if (!cleaned) continue;
    const norm = normalise(cleaned);
    if (!norm || seen.has(norm)) continue;
    seen.add(norm);
    candidates.push(cleaned);
    if (candidates.length === 5) break;
  }

  return { candidates, ttftMs };
}

type Variant = { label: string; withPartner: boolean };

async function main() {
  const key = loadKey();
  const casesPath = resolve(process.cwd(), "eval/cases.json");
  const cases = JSON.parse(readFileSync(casesPath, "utf8")) as EvalCase[];
  const variants: Variant[] = [
    { label: "with partner line", withPartner: true },
    { label: "without partner line", withPartner: false },
  ];

  console.log(`Model: ${MODEL}`);
  console.log(`Cases: ${cases.length}`);
  console.log(`Settings: max_tokens ${MAX_TOKENS}, temperature ${TEMPERATURE}, reasoning off\n`);

  for (const variant of variants) {
    let top1 = 0;
    let top5 = 0;
    const ttfts: number[] = [];
    const errors: string[] = [];
    const misses: string[] = [];

    for (const c of cases) {
      const request: SuggestRequest = {
        typed: c.typed,
        partner: variant.withPartner ? c.partner : "",
        recent: c.recent ?? [],
        profile: EVAL_PROFILE,
        recalled: [],
      };
      let result: CallResult;
      try {
        result = await callModel(key, request);
      } catch (error) {
        result = { candidates: [], ttftMs: 0, error: String(error) };
      }
      if (result.error) {
        errors.push(`${c.id}: ${result.error}`);
        continue;
      }
      ttfts.push(result.ttftMs);
      const wanted = normalise(c.intended);
      const got = result.candidates.map(normalise);
      if (got[0] === wanted) top1++;
      if (got.includes(wanted)) top5++;
      else misses.push(`${c.id} (${c.typed} → wanted "${c.intended}", got "${result.candidates[0] ?? ""}")`);
    }

    const n = cases.length - errors.length;
    console.log(`== ${variant.label} ==`);
    console.log(`  top-1 hit rate: ${((top1 / cases.length) * 100).toFixed(0)}% (${top1}/${cases.length})`);
    console.log(`  top-5 hit rate: ${((top5 / cases.length) * 100).toFixed(0)}% (${top5}/${cases.length})`);
    console.log(`  median time to first token: ${median(ttfts)} ms (${n} calls)`);
    if (errors.length) console.log(`  errors:\n    ${errors.join("\n    ")}`);
    if (misses.length) console.log(`  misses (top-5):\n    ${misses.join("\n    ")}`);
    console.log("");
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
