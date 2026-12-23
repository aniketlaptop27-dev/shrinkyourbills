import { z } from "zod";
import { MODELS } from "./pricing";

export const TASK_TYPES = [
  "chat",
  "classification",
  "summarisation",
  "codegen",
  "rag",
  "agentic",
] as const;
export type TaskType = (typeof TASK_TYPES)[number];

export const TASK_LABELS: Record<TaskType, string> = {
  chat: "Chat",
  classification: "Classification / extraction",
  summarisation: "Summarisation",
  codegen: "Code generation",
  rag: "RAG / Q&A",
  agentic: "Agentic / multi-step",
};

export const QUALITY_LEVELS = ["frontier", "good-enough", "cheapest"] as const;
export type QualityLevel = (typeof QUALITY_LEVELS)[number];

export const QUALITY_LABELS: Record<QualityLevel, string> = {
  frontier: "Must stay frontier",
  "good-enough": "Good enough is fine",
  cheapest: "Cheapest that works",
};

const modelIds = MODELS.map((m) => m.id) as [string, ...string[]];

/** One line of a workload, e.g. "support bot on Model A". Used for the form, the LLM intake and the engine. */
export const WorkloadLineSchema = z.object({
  label: z.string().trim().min(1).max(80),
  modelId: z.enum(modelIds),
  requestsPerMonth: z.number().int().min(1).max(1_000_000_000),
  inputTokens: z.number().int().min(1).max(2_000_000),
  outputTokens: z.number().int().min(1).max(200_000),
  taskType: z.enum(TASK_TYPES),
  quality: z.enum(QUALITY_LEVELS),
  /** Share (0-1) of each request's input that is a repeated prefix (system prompt, shared context). */
  cachedPrefixShare: z.number().min(0).max(1),
  /** Share (0-1) of requests that can wait up to 24 hours. */
  batchableShare: z.number().min(0).max(1),
});
export type WorkloadLine = z.infer<typeof WorkloadLineSchema>;

export const WorkloadSchema = z.object({
  lines: z.array(WorkloadLineSchema).min(1).max(10),
  /** Optional: monthly active users, to show cost per user (asked for in customer conversation 2). */
  activeUsers: z.number().int().min(1).max(1_000_000_000).optional(),
});
export type Workload = z.infer<typeof WorkloadSchema>;

export function emptyLine(): WorkloadLine {
  return {
    label: "My workload",
    modelId: "gpt-6.2-sol",
    requestsPerMonth: 10_000,
    inputTokens: 1_000,
    outputTokens: 300,
    taskType: "chat",
    quality: "good-enough",
    cachedPrefixShare: 0,
    batchableShare: 0,
  };
}
