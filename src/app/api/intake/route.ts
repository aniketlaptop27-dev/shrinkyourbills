import { callGemini, GeminiError } from "@/lib/gemini";
import { checkIntakeAllowed } from "@/lib/guard";
import { buildPrompt, IntakeRequestSchema, MAX_INTAKE_CHARS, parseIntakeReply } from "@/lib/intake";

/** POST { text } → { lines, notes } or { error }. The UI falls back to the manual form on any error. */
export async function POST(request: Request) {
  // Reject oversized bodies before parsing them.
  const raw = await request.text();
  if (raw.length > MAX_INTAKE_CHARS + 200) {
    return Response.json({ error: `Please keep it under ${MAX_INTAKE_CHARS} characters.` }, { status: 413 });
  }

  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return Response.json({ error: "Invalid request." }, { status: 400 });
  }
  const input = IntakeRequestSchema.safeParse(body);
  if (!input.success) {
    return Response.json({ error: input.error.issues[0].message }, { status: 400 });
  }

  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const allowed = checkIntakeAllowed(ip);
  if (!allowed.ok) return Response.json({ error: allowed.error }, { status: allowed.status });

  try {
    const result = await callGemini(buildPrompt(input.data.text));
    const parsed = parseIntakeReply(result.text);
    if (!parsed.ok) return Response.json({ error: parsed.error }, { status: 422 });
    return Response.json(parsed.reply);
  } catch (err) {
    const message = err instanceof GeminiError ? err.message : "The AI service didn't respond in time.";
    return Response.json({ error: `${message} You can fill in the form below instead.` }, { status: 502 });
  }
}
