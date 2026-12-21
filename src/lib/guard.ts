/**
 * Interim abuse protection for the AI intake (Day 5).
 *
 * In-memory, so limits reset when a server instance restarts and are per
 * instance. Day 6 moves the counters to Supabase so they hold across
 * instances. Even this version guarantees, per instance:
 * - at most PER_IP_PER_HOUR intake calls per IP per hour
 * - at most DAILY_CALL_CAP intake calls per UTC day in total
 *
 * Cost bound: Flash-Lite is $0.25 / $1.50 per 1M tokens; one call is about
 * 2,500 input + 600 output tokens, roughly $0.0015. 500 calls is about $0.75/day,
 * well under the $5/day cap in the brief.
 */
export const PER_IP_PER_HOUR = 10;
export const DAILY_CALL_CAP = 500;

const ipHits = new Map<string, number[]>();
let day = "";
let dayCount = 0;

export type GuardResult = { ok: true } | { ok: false; status: 429 | 503; error: string };

export function checkIntakeAllowed(ip: string, now = Date.now()): GuardResult {
  const today = new Date(now).toISOString().slice(0, 10);
  if (today !== day) {
    day = today;
    dayCount = 0;
    ipHits.clear();
  }
  if (dayCount >= DAILY_CALL_CAP) {
    return { ok: false, status: 503, error: "AI intake has hit today's limit. Please use the form below." };
  }
  const hourAgo = now - 60 * 60 * 1000;
  const hits = (ipHits.get(ip) ?? []).filter((t) => t > hourAgo);
  if (hits.length >= PER_IP_PER_HOUR) {
    ipHits.set(ip, hits);
    return { ok: false, status: 429, error: "Too many requests. Try again in an hour, or use the form below." };
  }
  hits.push(now);
  ipHits.set(ip, hits);
  dayCount += 1;
  return { ok: true };
}

/** For tests only. */
export function resetGuard() {
  ipHits.clear();
  day = "";
  dayCount = 0;
}
