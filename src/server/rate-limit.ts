/**
 * Fixed-window counters in memory. One app container serves everything (ADR-0003), so this is
 * enough to stop a script hammering the RSVP actions; Cloudflare's WAF rule sits in front of it.
 */
export function createRateLimiter({ limit, windowMs }: { limit: number; windowMs: number }) {
  const windows = new Map<string, { start: number; count: number }>();

  return {
    /** Counts one hit for `key`. False once the key is over its limit for this window. */
    hit(key: string, now = Date.now()): boolean {
      if (windows.size > 10_000) {
        for (const [k, w] of windows) if (now - w.start >= windowMs) windows.delete(k);
      }
      const current = windows.get(key);
      if (!current || now - current.start >= windowMs) {
        windows.set(key, { start: now, count: 1 });
        return true;
      }
      current.count += 1;
      return current.count <= limit;
    },
  };
}
