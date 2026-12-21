/**
 * Saves the form in localStorage so a reload keeps it (brief requirement).
 * Saved data is re-validated with zod on load, so an old or edited value
 * can never crash the page: anything invalid is dropped for a fresh line.
 */
import { z } from "zod";
import { LINE_FIELDS } from "./intake";
import { emptyLine, WorkloadLineSchema, type WorkloadLine } from "./workload";

const KEY = "shrinkyourbills:workload:v1";

export interface FormLine extends WorkloadLine {
  id: string;
  /** Fields filled by the AI intake that the user has not edited yet. */
  inferred: string[];
}

const StoredSchema = z.object({
  lines: z
    .array(WorkloadLineSchema.extend({ id: z.string().max(40), inferred: z.array(z.enum(LINE_FIELDS)) }))
    .min(1)
    .max(10),
});

/** The plain workload line, without the form-only fields. */
export function toWorkloadLine(l: FormLine): WorkloadLine {
  return {
    label: l.label,
    modelId: l.modelId,
    requestsPerMonth: l.requestsPerMonth,
    inputTokens: l.inputTokens,
    outputTokens: l.outputTokens,
    taskType: l.taskType,
    quality: l.quality,
    cachedPrefixShare: l.cachedPrefixShare,
    batchableShare: l.batchableShare,
  };
}

export function newId(): string {
  return Math.random().toString(36).slice(2, 10);
}

export function freshLine(): FormLine {
  return { ...emptyLine(), id: newId(), inferred: [] };
}

export function loadLines(): FormLine[] {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return [freshLine()];
    const parsed = StoredSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data.lines : [freshLine()];
  } catch {
    return [freshLine()];
  }
}

export function saveLines(lines: FormLine[]): void {
  try {
    localStorage.setItem(KEY, JSON.stringify({ lines }));
  } catch {
    // Private mode or storage full: the app still works, it just won't persist.
  }
}
