/**
 * Quality tiers per model and task type. Sources and judgement calls are in MODEL_TIERS.md.
 *
 * Tier 1 = frontier, tier 2 = strong, tier 3 = budget, null = not recommended for that task.
 *
 * How the table is built:
 * 1. Each model gets a base tier from the Artificial Analysis Intelligence Index
 *    (>= 50 → 1, 35-49 → 2, below 35 → 3). Models with no published index get a
 *    base tier by judgement from the provider's own positioning (flagged in MODEL_TIERS.md).
 * 2. Task adjustments:
 *    - classification and summarisation are narrow, well-specified tasks, so a tier-3
 *      model is promoted to tier 2 for them.
 *    - codegen and agentic need multi-step reasoning, so the smallest models
 *      (marked `tiny`) are not recommended for them.
 *    - tier 1 is never granted by an adjustment: "must stay frontier" means top models only.
 */
import { MODELS } from "./pricing";
import type { TaskType } from "./workload";

export type Tier = 1 | 2 | 3;

interface TierBasis {
  base: Tier;
  /** Artificial Analysis Intelligence Index, or null when not published. */
  aaIndex: number | null;
  /** Small enough that codegen/agentic use is not recommended. */
  tiny: boolean;
}

export const TIER_BASIS: Record<string, TierBasis> = {
  "claude-fable-5-2": { base: 1, aaIndex: 62, tiny: false },
  "gpt-6.3-astra": { base: 1, aaIndex: 61, tiny: false },
  "claude-opus-5-5": { base: 1, aaIndex: 55, tiny: false },
  "gpt-6.2-sol": { base: 1, aaIndex: 54, tiny: false },
  "claude-sonnet-5-5": { base: 1, aaIndex: 52, tiny: false },
  "gemini-3.1-pro-preview": { base: 1, aaIndex: null, tiny: false },
  "gpt-6.1-terra": { base: 2, aaIndex: 47, tiny: false },
  "deepseek-flash": { base: 2, aaIndex: 38, tiny: false },
  "deepseek-v4-pro": { base: 2, aaIndex: null, tiny: false },
  "gemini-3.5-flash": { base: 2, aaIndex: null, tiny: false },
  "claude-haiku-5-5": { base: 3, aaIndex: 34, tiny: false },
  "gpt-6-luna": { base: 3, aaIndex: 24, tiny: false },
  "mistral-large-4": { base: 3, aaIndex: 24, tiny: false },
  "groq-gpt-oss-120b": { base: 3, aaIndex: null, tiny: false },
  "gemini-3.1-flash-lite": { base: 3, aaIndex: null, tiny: false },
  "mistral-small-4": { base: 3, aaIndex: null, tiny: false },
  "groq-gpt-oss-20b": { base: 3, aaIndex: null, tiny: true },
  "ministral-3-3b": { base: 3, aaIndex: null, tiny: true },
};

const EASY_TASKS: readonly TaskType[] = ["classification", "summarisation"];
const HARD_TASKS: readonly TaskType[] = ["codegen", "agentic"];

export function tierFor(modelId: string, task: TaskType): Tier | null {
  const b = TIER_BASIS[modelId];
  if (!b) return null;
  if (b.tiny && HARD_TASKS.includes(task)) return null;
  if (b.base === 3 && EASY_TASKS.includes(task)) return 2;
  return b.base;
}

export const TIER_LABELS: Record<Tier, string> = { 1: "Frontier", 2: "Strong", 3: "Budget" };

// Fail fast if a model is added to pricing.ts without a tier.
for (const m of MODELS) {
  if (!TIER_BASIS[m.id]) throw new Error(`Missing tier basis for ${m.id}`);
}
