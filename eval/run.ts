// Accuracy check through the running app's real path: for each case it calls
// /api/recall with the demo persona's phrase bank (as the app does on a
// partner line), then /api/suggest with the recalled phrases, and measures
// top-1 and top-5 hit rates, time to first reply and keys saved.
//
// Usage: EVAL_BASE_URL=http://localhost:3000 npx tsx eval/run.ts
// Writes eval/results.md. The key is never read here — the running app holds
// it server-side.

import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import type { RecallResponse, SuggestEvent, SuggestRequest } from "../lib/contract";
import { REPLY_MODEL, RERANK_MODEL } from "../lib/fireworks";
import { keysSaved } from "../lib/keys/keys-saved";
import { DEMO_PROFILE } from "../lib/profile/demo-persona";

const BASE = process.env.EVAL_BASE_URL ?? "http://localhost:3000";
const RECENT_TURNS = 6;

type EvalCase = {
  id: string;
  partner: string;
  typed: string;
  intended: string;
  recent?: SuggestRequest["recent"];
};

export function normalise(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, "")
    .replace(/\s+/g, " ")
    .trim();
}

// Keys saved for a case, counted over hits only: null when the intended reply
// was not offered, so a miss never gets credit for some other reply.
export function keysSavedForReply(
  candidates: string[],
  intended: string,
  typed: string,
): number | null {
  const wanted = normalise(intended);
  const hitIndex = candidates.map(normalise).indexOf(wanted);
  if (hitIndex < 0) return null;
  return keysSaved(candidates[hitIndex], typed.length);
}

function median(values: number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0 ? Math.round((sorted[mid - 1] + sorted[mid]) / 2) : sorted[mid];
}

function percentile(values: number[], p: number): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.min(sorted.length - 1, Math.ceil((p / 100) * sorted.length) - 1)];
}

async function recallFor(caseValue: EvalCase): Promise<string[]> {
  try {
    const response = await fetch(`${BASE}/api/recall`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        partner: caseValue.partner,
        recent: caseValue.recent ?? [],
        phrases: DEMO_PROFILE.phrases.map(({ id, text }) => ({ id, text })),
      }),
    });
    if (!response.ok) return [];
    const data = (await response.json()) as RecallResponse;
    const byId = new Map(DEMO_PROFILE.phrases.map((phrase) => [phrase.id, phrase.text]));
    return (data.ids ?? [])
      .map((id) => byId.get(id))
      .filter((text): text is string => typeof text === "string")
      .slice(0, 8);
  } catch {
    return [];
  }
}

type SuggestOutcome = {
  candidates: string[];
  msToFirst: number;
  error?: string;
};

async function suggestFor(caseValue: EvalCase, recalled: string[]): Promise<SuggestOutcome> {
  const request: SuggestRequest = {
    typed: caseValue.typed,
    partner: caseValue.partner,
    recent: (caseValue.recent ?? []).slice(-RECENT_TURNS),
    profile: {
      name: DEMO_PROFILE.name,
      facts: DEMO_PROFILE.facts,
      style: DEMO_PROFILE.style,
    },
    recalled,
  };

  const started = performance.now();
  const candidates: string[] = [];
  const response = await fetch(`${BASE}/api/suggest`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(request),
  });

  if (!response.ok || !response.body) {
    return { candidates: [], msToFirst: 0, error: `HTTP ${response.status}` };
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let msToFirst = 0;
  let error: string | undefined;

  outer: for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    let newline = buffer.indexOf("\n");
    while (newline >= 0) {
      const line = buffer.slice(0, newline).trim();
      buffer = buffer.slice(newline + 1);
      newline = buffer.indexOf("\n");
      if (!line) continue;
      let event: SuggestEvent;
      try {
        event = JSON.parse(line) as SuggestEvent;
      } catch {
        continue;
      }
      if (event.type === "candidate") {
        if (msToFirst === 0) msToFirst = Math.round(performance.now() - started);
        if (!event.text) continue;
        // the route already caps and dedupes; collect in order
        if (!candidates.includes(event.text)) candidates.push(event.text);
      } else if (event.type === "error") {
        error = event.code;
        break outer;
      }
    }
  }

  return { candidates: candidates.slice(0, 5), msToFirst, error };
}

async function main() {
  const casesPath = resolve(process.cwd(), "eval/cases.json");
  const cases = JSON.parse(readFileSync(casesPath, "utf8")) as EvalCase[];

  let top1 = 0;
  let top5 = 0;
  const ttfts: number[] = [];
  const saved: number[] = [];
  const failures: string[] = [];

  for (const caseValue of cases) {
    const recalled = await recallFor(caseValue);
    const outcome = await suggestFor(caseValue, recalled);
    if (outcome.error) {
      failures.push(`${caseValue.id}: ${outcome.error}`);
      continue;
    }
    ttfts.push(outcome.msToFirst);

    const wanted = normalise(caseValue.intended);
    const got = outcome.candidates.map(normalise);
    const hitIndex = got.indexOf(wanted);
    if (hitIndex === 0) top1 += 1;
    if (hitIndex >= 0) top5 += 1;

    // Keys saved is counted over hits only: a miss is left out rather than
    // credited with whatever reply came first. Keys pressed = one per typed
    // character, letters and spaces alike, as the on-screen keys count them.
    const savedForCase = keysSavedForReply(
      outcome.candidates,
      caseValue.intended,
      caseValue.typed,
    );
    if (savedForCase !== null) saved.push(savedForCase);
  }

  const date = new Intl.DateTimeFormat("en-IN", {
    dateStyle: "long",
    timeStyle: "short",
    timeZone: "Asia/Kolkata",
  }).format(new Date());

  const initials = cases.filter((c) => c.typed.split(/\s+/).every((t) => t.length === 1)).length;
  const mixed = cases.length - initials;

  const lines = [
    "# Reply accuracy check",
    "",
    `Run on ${date} IST, against ${BASE} (the app's real /api/recall + /api/suggest path, demo persona, keys held server-side).`,
    "",
    "- Reply model: " + REPLY_MODEL,
    "- Recall model: " + RERANK_MODEL,
    `- Cases: ${cases.length} (${initials} typed as initials, ${mixed} mixing initials and whole words), temperature 0.4, max_tokens 200, reasoning off`,
    "",
    "| Measure | Result |",
    "|---|---|",
    `| Top-1 hit rate | ${((top1 / cases.length) * 100).toFixed(0)}% (${top1}/${cases.length}) |`,
    `| Top-5 hit rate | ${((top5 / cases.length) * 100).toFixed(0)}% (${top5}/${cases.length}) |`,
    `| Median time to first reply | ${median(ttfts)} ms |`,
    `| p90 time to first reply | ${percentile(ttfts, 90)} ms |`,
    `| Mean keys saved per hit | ${saved.length === 0 ? "n/a" : (saved.reduce((a, b) => a + b, 0) / saved.length).toFixed(1)} |`,
    "",
    "A hit means the case's intended reply appears verbatim among the five, after normalising case, spacing and punctuation. Keys saved counts the non-space characters of the spoken reply minus the keys pressed for it (one per typed character), counted over hits only: a case whose intended reply was not offered is left out.",
  ];
  if (failures.length > 0) {
    lines.push("", `Failed calls (${failures.length}):`, ...failures.map((f) => `- ${f}`));
  }

  const outPath = resolve(process.cwd(), "eval/results.md");
  writeFileSync(outPath, `${lines.join("\n")}\n`, "utf8");
  console.log(lines.join("\n"));
  console.log(`\nWritten to ${outPath}`);
}

const isDirectRun =
  process.argv[1] !== undefined && resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isDirectRun) {
  main().catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  });
}
