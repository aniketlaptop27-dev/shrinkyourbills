/**
 * Deterministic cost engine. No LLM is involved anywhere in this file.
 *
 * For each workload line, levers are applied in a fixed order, and each lever's
 * saving is measured against the cost left after the previous lever:
 *
 *   C0 current model, list price
 *   1. downgrade  → C1  cheapest model whose tier meets the user's quality bar
 *   2. routing    → C2  send a share of easy requests to a cheaper strong model
 *   3. caching    → C3  cache the repeated prefix on the models chosen in 1-2
 *   4. batch      → C4  batch-price the share of requests that can wait
 *   5. committed  → C5  Meterline's flat 20% off list price (shown separately)
 *
 * Because every saving is a difference of consecutive totals, the lever savings
 * add up exactly to C0 - C5 and nothing is counted twice. In particular, caching
 * is priced on the recommended model, never on the model being replaced.
 *
 * Why this order: the model choice changes the per-token price every other lever
 * multiplies, so it goes first. Routing only applies when the model was kept.
 * Caching and batch are per-token discounts on whatever model ends up serving the
 * request. The committed-capacity discount is a commercial term applied last.
 */
import { usd } from "./format";
import { MODELS, getModel, type ModelPrice } from "./pricing";
import { tierFor, type Tier } from "./tiers";
import { QUALITY_LABELS, TASK_LABELS, type QualityLevel, type TaskType, type Workload, type WorkloadLine } from "./workload";

export const ASSUMPTIONS = {
  /** Share of prefix tokens served from cache; the rest are cache writes (TTL expiries, cold starts). */
  cacheHitRate: 0.9,
  /** Providers only cache prefixes above about 1,024 tokens. */
  minCacheablePrefixTokens: 1024,
  /** Meterline committed-capacity discount, as given in the brief. */
  committedDiscount: 0.2,
  /**
   * Share of requests that are "easy" enough to route to a cheaper strong model
   * when the user keeps their current model. Conservative guesses per task:
   * short FAQ-style chat and simple lookups are common; agentic runs are not.
   */
  routableShare: {
    chat: 0.3,
    classification: 0.5,
    summarisation: 0.3,
    codegen: 0.15,
    rag: 0.3,
    agentic: 0,
  } satisfies Record<TaskType, number>,
  /** Below this monthly saving we tell the user their setup is already efficient. */
  efficientBelowUsd: 50,
  /** Above this monthly saving we surface Meterline prominently. */
  meterlineAboveUsd: 1000,
} as const;

const MAX_TIER: Record<QualityLevel, Tier> = { frontier: 1, "good-enough": 2, cheapest: 3 };

interface Levers {
  cache: boolean;
  batch: boolean;
}

/** Monthly USD cost of running a line on `model` with the given levers. */
export function monthlyCost(model: ModelPrice, line: WorkloadLine, levers: Levers): number {
  const { inputTokens: I, outputTokens: O, requestsPerMonth: R } = line;
  const prefix = line.cachedPrefixShare * I;
  const canCache =
    levers.cache && model.cacheRead !== null && prefix >= ASSUMPTIONS.minCacheablePrefixTokens;

  const h = ASSUMPTIONS.cacheHitRate;
  const uncachedInput = I * model.input;
  const cachedInput = canCache
    ? (I - prefix) * model.input +
      prefix * (h * (model.cacheRead as number) + (1 - h) * (model.cacheWrite ?? model.input))
    : uncachedInput;
  const output = O * model.output;

  const live = cachedInput + output;
  let batched = live;
  if (levers.batch && model.batchDiscount > 0) {
    const d = model.batchDiscount;
    batched = model.cacheAndBatchStack
      ? live * (1 - d)
      : Math.min((uncachedInput + output) * (1 - d), live); // discounts don't combine: take the better one
  }
  const b = levers.batch ? line.batchableShare : 0;
  return (R * ((1 - b) * live + b * batched)) / 1_000_000;
}

export function eligibleModels(task: TaskType, quality: QualityLevel): ModelPrice[] {
  const max = MAX_TIER[quality];
  return MODELS.filter((m) => {
    const t = tierFor(m.id, task);
    return t !== null && t <= max;
  });
}

export interface ModelOption {
  modelId: string;
  name: string;
  tier: Tier;
  monthlyCost: number;
  tradeoff: string;
}

export interface LeverSavings {
  downgrade: number;
  routing: number;
  caching: number;
  batch: number;
  committed: number;
}

export interface LineResult {
  label: string;
  /** The workload line this result was computed from (used by "Show the maths"). */
  input: WorkloadLine;
  currentModelId: string;
  recommendedModelId: string;
  routing: { targetModelId: string; share: number } | null;
  currentMonthly: number;
  /** After downgrade, routing, caching and batch (what the user can do on their own). */
  optimisedMonthly: number;
  /** After Meterline's committed-capacity discount as well. */
  withMeterlineMonthly: number;
  savings: LeverSavings;
  reason: string;
  topOptions: ModelOption[];
  /** True when the current model is below the tier the user asked for. */
  belowQualityBar: boolean;
}

function cheapestBy(models: ModelPrice[], cost: (m: ModelPrice) => number): ModelPrice | undefined {
  return [...models].sort((a, b) => cost(a) - cost(b) || a.id.localeCompare(b.id))[0];
}


export function analyseLine(line: WorkloadLine): LineResult {
  const current = getModel(line.modelId);
  const none: Levers = { cache: false, batch: false };
  const eligible = eligibleModels(line.taskType, line.quality);
  const currentTier = tierFor(current.id, line.taskType);
  const belowQualityBar = currentTier === null || currentTier > MAX_TIER[line.quality];

  const C0 = monthlyCost(current, line, none);

  // 1. Downgrade: cheapest eligible model at list price, only if it is actually cheaper.
  const cheapest = cheapestBy(eligible, (m) => monthlyCost(m, line, none));
  const rec = cheapest && monthlyCost(cheapest, line, none) < C0 ? cheapest : current;
  const C1 = monthlyCost(rec, line, none);

  // 2. Routing: only when the model was kept (otherwise the downgrade already moved all traffic).
  let routeTarget: ModelPrice | null = null;
  const share = ASSUMPTIONS.routableShare[line.taskType];
  if (rec.id === current.id && share > 0) {
    const strong = eligibleModels(line.taskType, "good-enough");
    const t = cheapestBy(strong, (m) => monthlyCost(m, line, none));
    if (t && monthlyCost(t, line, none) < C1) routeTarget = t;
  }
  const e = routeTarget ? share : 0;
  const mix = (lv: Levers) =>
    (1 - e) * monthlyCost(rec, line, lv) + (routeTarget ? e * monthlyCost(routeTarget, line, lv) : 0);

  const C2 = mix(none);
  const C3 = mix({ cache: true, batch: false });
  const C4 = mix({ cache: true, batch: true });
  const C5 = C4 * (1 - ASSUMPTIONS.committedDiscount);

  const topOptions: ModelOption[] = [...eligible]
    .map((m) => ({ m, cost: monthlyCost(m, line, { cache: true, batch: true }) }))
    .sort((a, b) => a.cost - b.cost || a.m.id.localeCompare(b.m.id))
    .slice(0, 3)
    .map(({ m, cost }) => {
      const tier = tierFor(m.id, line.taskType) as Tier;
      return {
        modelId: m.id,
        name: m.name,
        tier,
        monthlyCost: cost,
        tradeoff:
          m.cacheRead === null
            ? "No published cache price, so long repeated prompts are not discounted."
            : tier === 1
              ? "Top quality tier; the most expensive of the three."
              : m.openWeight
                ? "Open-weight model on a hosted provider; easy to self-host later."
                : `Tier ${tier} for this task: check your prompts still work, then try it on a small slice of traffic first.`,
      };
    });

  const savings: LeverSavings = {
    downgrade: C0 - C1,
    routing: C1 - C2,
    caching: C2 - C3,
    batch: C3 - C4,
    committed: C4 - C5,
  };

  let reason: string;
  if (belowQualityBar && rec.id === current.id) {
    const fix = cheapestBy(eligible, (m) => monthlyCost(m, line, none));
    reason = fix
      ? `${current.name} is below your "${QUALITY_LABELS[line.quality].toLowerCase()}" bar for ${TASK_LABELS[line.taskType].toLowerCase()}. The cheapest model that meets it is ${fix.name} at ${usd(monthlyCost(fix, line, none))}/mo, so the savings shown keep your current model.`
      : `${current.name} is below the quality bar you picked for this task.`;
  } else if (rec.id !== current.id) {
    // Say both prices, so the sentence matches the line's headline, and name only the discounts that apply.
    const extras = discountLabel(C2 - C3, C3 - C4);
    reason =
      `${rec.name} meets your "${QUALITY_LABELS[line.quality].toLowerCase()}" bar for this task. ` +
      `It costs ${usd(C1)}/mo at list price instead of ${usd(C0)}/mo` +
      (extras ? `, and ${usd(C4)}/mo with ${extras}.` : ".");
  } else if (routeTarget) {
    reason = `Keep ${current.name}, but send about ${Math.round(e * 100)}% of easy requests to ${routeTarget.name}.`;
  } else if (C0 - C4 > 0.005) {
    reason = `${current.name} is already the cheapest model that meets your bar; savings come from ${discountLabel(C2 - C3, C3 - C4) || "pricing"}.`;
  } else {
    reason = `${current.name} is already the cheapest option for this workload.`;
  }

  return {
    label: line.label,
    input: line,
    currentModelId: current.id,
    recommendedModelId: rec.id,
    routing: routeTarget ? { targetModelId: routeTarget.id, share: e } : null,
    currentMonthly: C0,
    optimisedMonthly: C4,
    withMeterlineMonthly: C5,
    savings,
    reason,
    topOptions,
    belowQualityBar,
  };
}

export type Verdict = "efficient" | "savings" | "meterline";

export interface Report {
  lines: LineResult[];
  currentMonthly: number;
  optimisedMonthly: number;
  withMeterlineMonthly: number;
  monthlySavings: number;
  annualSavings: number;
  leverTotals: LeverSavings;
  verdict: Verdict;
  /** Cost per active user per month, when the user gave an active-user count. */
  perUser: { current: number; optimised: number } | null;
}

/** A line's share (0-1) of the current total bill. */
export function shareOfBill(line: LineResult, report: Report): number {
  return report.currentMonthly > 0 ? line.currentMonthly / report.currentMonthly : 0;
}

export function analyseWorkload(workload: Workload): Report {
  // Most expensive feature first, so the biggest cost driver is the first thing users see.
  const lines = workload.lines.map(analyseLine).sort((a, b) => b.currentMonthly - a.currentMonthly);
  const sum = (f: (l: LineResult) => number) => lines.reduce((acc, l) => acc + f(l), 0);
  const currentMonthly = sum((l) => l.currentMonthly);
  const optimisedMonthly = sum((l) => l.optimisedMonthly);
  const withMeterlineMonthly = sum((l) => l.withMeterlineMonthly);
  const monthlySavings = currentMonthly - optimisedMonthly;
  const leverTotals: LeverSavings = {
    downgrade: sum((l) => l.savings.downgrade),
    routing: sum((l) => l.savings.routing),
    caching: sum((l) => l.savings.caching),
    batch: sum((l) => l.savings.batch),
    committed: sum((l) => l.savings.committed),
  };
  const verdict: Verdict =
    monthlySavings < ASSUMPTIONS.efficientBelowUsd
      ? "efficient"
      : monthlySavings > ASSUMPTIONS.meterlineAboveUsd
        ? "meterline"
        : "savings";
  return {
    lines,
    currentMonthly,
    optimisedMonthly,
    withMeterlineMonthly,
    monthlySavings,
    annualSavings: monthlySavings * 12,
    leverTotals,
    verdict,
    perUser: workload.activeUsers
      ? { current: currentMonthly / workload.activeUsers, optimised: optimisedMonthly / workload.activeUsers }
      : null,
  };
}

/** "caching", "batch", "caching and batch" or "": only the discounts that actually lowered the price. */
export function discountLabel(cachingSaving: number, batchSaving: number): string {
  const parts: string[] = [];
  if (cachingSaving > 0.005) parts.push("caching");
  if (batchSaving > 0.005) parts.push("batch");
  return parts.join(" and ");
}
