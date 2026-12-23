import { callGemini, GeminiError } from "@/lib/gemini";
import { buildPrompt, IntakeRequestSchema, MAX_INTAKE_CHARS, parseIntakeReply } from "@/lib/intake";
import { checkIntake, recordIntakeSpend } from "@/lib/limits";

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

  // Per-IP limit and the daily AI budget, checked before any money is spent.
  const allowed = await checkIntake(request);
  if (!allowed.ok) return Response.json({ error: allowed.error }, { status: allowed.status });

  try {
    const result = await callGemini(buildPrompt(input.data.text));
    await recordIntakeSpend(result.inputTokens, result.outputTokens);
    const parsed = parseIntakeReply(result.text);
    if (!parsed.ok) return Response.json({ error: parsed.error }, { status: 422 });
    return Response.json(parsed.reply);
  } catch (err) {
    const message = err instanceof GeminiError ? err.message : "The AI service didn't respond in time.";
    return Response.json({ error: `${message} You can fill in the form below instead.` }, { status: 502 });
  }
}
