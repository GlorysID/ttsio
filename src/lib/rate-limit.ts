// shortcut: in-memory sliding window, single server instance only; move to Redis/DB before scaling out.
const hits = new Map<string, { times: number[]; windowMs: number }>();
const SWEEP_AT = 1000;

/** Returns true when the call is allowed (and records it), false when `key` exceeded `limit` in `windowMs`. */
export function rateLimit(key: string, limit: number, windowMs: number, now = Date.now()): boolean {
  // Bound memory: once the map is large, drop every key whose window has fully expired.
  if (hits.size > SWEEP_AT) {
    for (const [k, v] of hits) {
      if (now - v.times[v.times.length - 1] >= v.windowMs) hits.delete(k);
    }
  }

  const recent = (hits.get(key)?.times ?? []).filter((t) => now - t < windowMs);
  const allowed = recent.length < limit;
  if (allowed) recent.push(now);
  hits.set(key, { times: recent, windowMs });
  return allowed;
}

/** Number of tracked keys (for tests). */
export const rateLimitSize = () => hits.size;
