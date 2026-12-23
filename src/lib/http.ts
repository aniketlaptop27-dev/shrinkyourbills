/** Reads a JSON body, refusing anything larger than maxChars before parsing it. */
export async function readJson(
  request: Request,
  maxChars: number,
): Promise<{ ok: true; body: unknown } | { ok: false; response: Response }> {
  const raw = await request.text();
  if (raw.length > maxChars) {
    return { ok: false, response: Response.json({ error: "Request too large." }, { status: 413 }) };
  }
  try {
    return { ok: true, body: JSON.parse(raw) };
  } catch {
    return { ok: false, response: Response.json({ error: "Invalid request." }, { status: 400 }) };
  }
}

/** Largest workload body we accept: 10 lines is well under this. */
export const MAX_WORKLOAD_CHARS = 8_000;
