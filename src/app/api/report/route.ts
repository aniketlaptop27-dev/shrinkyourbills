import { dbConfigured } from "@/lib/db";
import { MAX_WORKLOAD_CHARS, readJson } from "@/lib/http";
import { checkLimit } from "@/lib/limits";
import { saveReport } from "@/lib/reports";
import { ShareRequestSchema, shareUrl } from "@/lib/share";

/** POST { workload } → { id, url }: saves a public, anonymised copy of the report. */
export async function POST(request: Request) {
  const read = await readJson(request, MAX_WORKLOAD_CHARS);
  if (!read.ok) return read.response;
  const input = ShareRequestSchema.safeParse(read.body);
  if (!input.success) return Response.json({ error: "That workload isn't valid." }, { status: 400 });

  if (!dbConfigured()) return Response.json({ error: "Sharing isn't set up yet." }, { status: 503 });
  const limit = await checkLimit("share", request);
  if (!limit.ok) return Response.json({ error: limit.error }, { status: limit.status });

  try {
    const id = await saveReport(input.data.workload);
    return Response.json({ id, url: shareUrl(new URL(request.url).origin, id) });
  } catch {
    return Response.json({ error: "Couldn't save the report. Please try again." }, { status: 502 });
  }
}
