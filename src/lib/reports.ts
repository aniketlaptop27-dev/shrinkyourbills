/** Saving and loading shared reports (server only). */
import { dbConfigured, insertRow, selectById } from "./db";
import { analyseWorkload } from "./engine";
import { stripForSharing } from "./share";
import { WorkloadSchema, type Workload } from "./workload";

interface ReportRow {
  id: string;
  created_at: string;
  workload: unknown;
}

/** Stores a stripped copy of the workload and returns the new report id. */
export async function saveReport(workload: Workload): Promise<string> {
  const clean = stripForSharing(workload);
  const report = analyseWorkload(clean);
  const row = await insertRow<ReportRow>("reports", {
    workload: clean,
    monthly_current: Math.round(report.currentMonthly * 100) / 100,
    monthly_savings: Math.round(report.monthlySavings * 100) / 100,
  });
  return row.id;
}

/** Loads a shared workload. Re-validated, so a bad row can never break the page. */
export async function loadReport(id: string): Promise<{ workload: Workload; createdAt: string } | null> {
  if (!dbConfigured()) return null;
  const row = await selectById<ReportRow>("reports", id, "id,created_at,workload");
  if (!row) return null;
  const parsed = WorkloadSchema.safeParse(row.workload);
  return parsed.success ? { workload: parsed.data, createdAt: row.created_at } : null;
}
