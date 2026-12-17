import type { RecallRequest, RecallResponse } from "@/lib/contract";

// Mock route for the foundation: returns the first eight phrase ids it was given, in order.
// The reranker route replaces this in the recall feature.

const MAX_IDS = 8;

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as Partial<RecallRequest> | null;
  const phrases = Array.isArray(body?.phrases) ? body.phrases : [];
  const ids = phrases
    .map((p) => p?.id)
    .filter((id): id is string => typeof id === "string" && id.length > 0)
    .slice(0, MAX_IDS);

  return Response.json({ ids } satisfies RecallResponse);
}
