/**
 * What a public share link stores. Personal information is stripped:
 * use-case names (which people often fill with company or client names)
 * are replaced, and no email, IP or plain-English text is ever saved.
 */
import { z } from "zod";
import { WorkloadSchema, type Workload } from "./workload";

export const ShareRequestSchema = z.object({ workload: WorkloadSchema });

export const LeadRequestSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(254),
  kind: z.enum(["report", "price_alert"]),
  workload: WorkloadSchema,
});

export function stripForSharing(workload: Workload): Workload {
  return {
    ...workload,
    lines: workload.lines.map((line, i) => ({ ...line, label: `Use case ${i + 1}` })),
  };
}

export const REPORT_ID = z.uuid();

export function shareUrl(origin: string, id: string): string {
  return `${origin.replace(/\/$/, "")}/r/${id}`;
}
