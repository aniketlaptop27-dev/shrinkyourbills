/**
 * Minimal server-only Supabase client over its REST API (PostgREST).
 *
 * The secret key goes in the `apikey` header only: Supabase's new secret keys
 * are not JWTs, so they must not be sent as `Authorization: Bearer`.
 * Never import this file from a client component.
 */
const URL_ENV = "SUPABASE_URL";
const KEY_ENV = "SUPABASE_SERVICE_ROLE_KEY";

export class DbError extends Error {}

export function dbConfigured(): boolean {
  return Boolean(process.env[URL_ENV] && process.env[KEY_ENV]);
}

async function request<T>(path: string, init: RequestInit & { prefer?: string } = {}): Promise<T> {
  const base = process.env[URL_ENV];
  const key = process.env[KEY_ENV];
  if (!base || !key) throw new DbError("Database is not configured.");

  const headers: Record<string, string> = { apikey: key, "Content-Type": "application/json" };
  if (init.prefer) headers.Prefer = init.prefer;

  const res = await fetch(`${base.replace(/\/$/, "")}/rest/v1/${path}`, {
    ...init,
    headers,
    cache: "no-store",
    signal: AbortSignal.timeout(8_000),
  });
  if (!res.ok) throw new DbError(`Database request failed (${res.status}).`);
  const text = await res.text();
  return (text ? JSON.parse(text) : null) as T;
}

/** Calls a Postgres function from supabase/schema.sql. */
export function rpc<T>(fn: string, args: Record<string, unknown>): Promise<T> {
  return request<T>(`rpc/${fn}`, { method: "POST", body: JSON.stringify(args) });
}

/** Inserts one row and returns it. */
export async function insertRow<T>(table: string, row: Record<string, unknown>): Promise<T> {
  const rows = await request<T[]>(table, {
    method: "POST",
    body: JSON.stringify(row),
    prefer: "return=representation",
  });
  return rows[0];
}

/** Returns the row with this id, or null. */
export async function selectById<T>(table: string, id: string, columns = "*"): Promise<T | null> {
  const rows = await request<T[]>(`${table}?id=eq.${encodeURIComponent(id)}&select=${columns}&limit=1`);
  return rows[0] ?? null;
}
