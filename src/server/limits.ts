import "server-only";
import { isIP } from "node:net";

/**
 * Counters live in the memory of one server process. On a serverless host every instance has its own
 * and they vanish on restart, so there they slow abuse down but do not cap it. Keep AI off in such a
 * deployment until the counters move to a shared store (docs/YAYIN.md).
 */
const MAX_KEYS = 10_000;

export class WindowCounter {
  private hits = new Map<string, { count: number; resetAt: number }>();
  constructor(private readonly windowMs: number) {}
  /** Counts one hit and returns the total in the current window. */
  hit(key: string, now: number): { count: number; retryAfterMs: number } {
    let entry = this.hits.get(key);
    if (!entry || entry.resetAt <= now) {
      this.hits.delete(key);
      // The window is constant, so insertion order is expiry order and the first key is the oldest.
      if (this.hits.size >= MAX_KEYS) this.hits.delete(this.hits.keys().next().value!);
      this.hits.set(key, (entry = { count: 0, resetAt: now + this.windowMs }));
    }
    return { count: ++entry.count, retryAfterMs: entry.resetAt - now };
  }
}

export class DailyCap {
  private day = ""; private used = 0;
  constructor(private readonly max: number) {}
  /** Takes one call from today's (UTC) allowance. False when it is used up. */
  take(now: number): boolean {
    const today = new Date(now).toISOString().slice(0, 10);
    if (today !== this.day) { this.day = today; this.used = 0; }
    return this.used < this.max && ++this.used > 0;
  }
}

/** One IPv6 customer usually owns a whole /64, so the first four groups are the visitor. */
function networkOf(ip: string): string {
  if (isIP(ip) !== 6) return ip;
  const mapped = ip.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/i);
  if (mapped) return mapped[1]!;
  const [head = "", tail] = ip.split("%")[0]!.split("::");
  const left = head ? head.split(":") : [], right = tail ? tail.split(":") : [];
  const groups = tail === undefined ? left : [...left, ...Array<string>(Math.max(0, 8 - left.length - right.length)).fill("0"), ...right];
  return groups.slice(0, 4).map((g) => parseInt(g, 16).toString(16)).join(":");
}

/**
 * Null when no trusted header is configured: any other header is written by the visitor and proves nothing.
 * In a list the last entry is used, because that is the one the nearest proxy added.
 */
export function visitorKey(headers: Headers, trustedHeader: string | undefined): string | null {
  if (!trustedHeader) return null;
  const ip = headers.get(trustedHeader)?.split(",").at(-1)?.trim() ?? "";
  return isIP(ip) ? networkOf(ip) : "unknown";
}
