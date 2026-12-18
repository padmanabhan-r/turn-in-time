// Per-visitor politeness limit, in memory per server instance: 30 reply
// calls per 10 seconds. The prepaid balance is the hard cap; this only keeps
// one visitor from spending it in a burst.

const LIMIT = 30;
const WINDOW_MS = 10_000;
const PRUNE_ABOVE = 1_000;

const calls = new Map<string, number[]>();

// A visitor is the first forwarded address, else the same-origin caller.
export function visitorOf(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  return forwarded?.split(",")[0]?.trim() || "local";
}

export function allow(visitor: string, now: number): boolean {
  const recent = (calls.get(visitor) ?? []).filter((at) => now - at < WINDOW_MS);
  if (recent.length >= LIMIT) {
    calls.set(visitor, recent);
    return false;
  }
  recent.push(now);
  calls.set(visitor, recent);

  if (calls.size > PRUNE_ABOVE) {
    for (const [key, times] of calls) {
      if (times.every((at) => now - at >= WINDOW_MS)) calls.delete(key);
    }
  }
  return true;
}
