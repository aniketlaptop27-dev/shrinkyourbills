/**
 * Abuse protection shared by all server routes.
 *
 * With Supabase configured, counters live in the database (supabase/schema.sql),
 * so limits hold across every server instance and restart. Without it (local
 * development, tests), the in-memory guard from guard.ts is used instead.
 */
import { createHash } from "node:crypto";
import { dbConfigured, rpc } from "./db";
import { checkIntakeAllowed } from "./guard";
import { getModel } from "./pricing";
import { GEMINI_MODEL } from "./gemini";

export const LIMITS = {
  intake: { perHour: 10 },
  lead: { perHour: 5 },
  share: { perHour: 30 },
} as const;

/** Hard daily cap on AI spend, well under the $5/day the brief allows. */
export const DAILY_AI_CAP_USD = 1;

export type LimitResult = { ok: true } | { ok: false; status: 429 | 503; error: string };

const TOO_MANY: LimitResult = { ok: false, status: 429, error: "Too many requests. Please try again in an hour." };

export function clientIp(request: Request): string {
  return request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
}

/** Salted hash, so we can rate-limit and de-duplicate without storing anyone's IP. */
export function hashIp(ip: string): string {
  const salt = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "local-dev";
  return createHash("sha256").update(`${salt}:${ip}`).digest("hex").slice(0, 32);
}

const memory = new Map<string, number[]>();

async function hit(key: string, perHour: number): Promise<boolean> {
  if (dbConfigured()) {
    return rpc<boolean>("hit_rate_limit", { p_key: key, p_limit: perHour, p_window_seconds: 3600 });
  }
  const now = Date.now();
  const hits = (memory.get(key) ?? []).filter((t) => t > now - 3_600_000);
  hits.push(now);
  memory.set(key, hits);
  return hits.length <= perHour;
}

export async function checkLimit(kind: keyof typeof LIMITS, request: Request): Promise<LimitResult> {
  const key = `${kind}:${hashIp(clientIp(request))}`;
  try {
    return (await hit(key, LIMITS[kind].perHour)) ? { ok: true } : TOO_MANY;
  } catch {
    // If the database is down, fail closed for AI calls (they cost money) and open for the rest.
    return kind === "intake" ? { ok: false, status: 503, error: "Please try again in a minute." } : { ok: true };
  }
}

/** Checks the per-IP limit and the daily AI budget before calling the model. */
export async function checkIntake(request: Request): Promise<LimitResult> {
  if (!dbConfigured()) return checkIntakeAllowed(clientIp(request));
  const limit = await checkLimit("intake", request);
  if (!limit.ok) return limit;
  try {
    const ok = await rpc<boolean>("ai_budget_ok", { p_cap_usd: DAILY_AI_CAP_USD });
    return ok
      ? { ok: true }
      : { ok: false, status: 503, error: "The AI helper has reached today's budget. Please use the form below." };
  } catch {
    return { ok: false, status: 503, error: "Please try again in a minute." };
  }
}

/** Cost in USD of one intake call, at the paid-tier list price of the intake model. */
export function intakeCostUsd(inputTokens: number, outputTokens: number): number {
  let model;
  try {
    model = getModel(GEMINI_MODEL);
  } catch {
    model = getModel("gemini-3.1-flash-lite");
  }
  return (inputTokens * model.input + outputTokens * model.output) / 1_000_000;
}

export async function recordIntakeSpend(inputTokens: number, outputTokens: number): Promise<void> {
  if (!dbConfigured()) return;
  try {
    await rpc("record_ai_spend", { p_cost_usd: intakeCostUsd(inputTokens, outputTokens) });
  } catch {
    // Spend logging must never break the user's request.
  }
}
