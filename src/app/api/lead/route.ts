import { dbConfigured, insertRow } from "@/lib/db";
import { buildEmail, sendEmail } from "@/lib/email";
import { analyseWorkload } from "@/lib/engine";
import { MAX_WORKLOAD_CHARS, readJson } from "@/lib/http";
import { checkLimit, clientIp, hashIp } from "@/lib/limits";
import { saveReport } from "@/lib/reports";
import { LeadRequestSchema, shareUrl } from "@/lib/share";

/**
 * POST { email, kind, workload } → { ok, url, emailSent }.
 * Saves the lead and an anonymised report, then sends the transactional email.
 * The lead is kept even if the email can't be delivered.
 */
export async function POST(request: Request) {
  const read = await readJson(request, MAX_WORKLOAD_CHARS);
  if (!read.ok) return read.response;
  const input = LeadRequestSchema.safeParse(read.body);
  if (!input.success) {
    const emailIssue = input.error.issues.some((i) => i.path[0] === "email");
    return Response.json({ error: emailIssue ? "Please enter a valid email address." : "Invalid request." }, { status: 400 });
  }

  if (!dbConfigured()) return Response.json({ error: "Sign-up isn't set up yet." }, { status: 503 });
  const limit = await checkLimit("lead", request);
  if (!limit.ok) return Response.json({ error: limit.error }, { status: limit.status });

  const { email, kind, workload } = input.data;
  const report = analyseWorkload(workload);

  try {
    const id = await saveReport(workload);
    const url = shareUrl(new URL(request.url).origin, id);
    const emailSent = await sendEmail(email, buildEmail(kind, report, url));
    await insertRow("leads", {
      email,
      kind,
      report_id: id,
      monthly_current: Math.round(report.currentMonthly * 100) / 100,
      monthly_savings: Math.round(report.monthlySavings * 100) / 100,
      ip_hash: hashIp(clientIp(request)),
      email_sent: emailSent,
    });
    return Response.json({ ok: true, url, emailSent });
  } catch {
    return Response.json({ error: "Couldn't save your sign-up. Please try again." }, { status: 502 });
  }
}
