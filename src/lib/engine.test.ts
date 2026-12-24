import { describe, expect, it } from "vitest";
import { ASSUMPTIONS, analyseLine, analyseWorkload, eligibleModels, monthlyCost } from "./engine";
import { getModel } from "./pricing";
import { tierFor } from "./tiers";
import type { WorkloadLine } from "./workload";

const base: WorkloadLine = {
  label: "test",
  modelId: "gpt-6.3-astra",
  requestsPerMonth: 100_000,
  inputTokens: 2_000,
  outputTokens: 500,
  taskType: "chat",
  quality: "good-enough",
  cachedPrefixShare: 0,
  batchableShare: 0,
};
const line = (o: Partial<WorkloadLine>): WorkloadLine => ({ ...base, ...o });
const none = { cache: false, batch: false };

describe("cost engine", () => {
  it("computes current monthly cost from list prices", () => {
    // 100k requests × (2,000 × $8 + 500 × $40) / 1M = $3,600
    expect(monthlyCost(getModel("gpt-6.3-astra"), base, none)).toBeCloseTo(3600, 6);
    expect(analyseLine(base).currentMonthly).toBeCloseTo(3600, 6);
  });

  it("downgrades to the cheapest model that meets the quality bar, and never to a pricier one", () => {
    const r = analyseLine(base);
    const rec = getModel(r.recommendedModelId);
    const recTier = tierFor(rec.id, "chat");
    expect(recTier).not.toBeNull();
    expect(recTier!).toBeLessThanOrEqual(2);
    for (const m of eligibleModels("chat", "good-enough")) {
      expect(monthlyCost(rec, base, none)).toBeLessThanOrEqual(monthlyCost(m, base, none) + 1e-9);
    }
    // Already on the cheapest eligible model: nothing to downgrade.
    const kept = analyseLine(line({ modelId: rec.id }));
    expect(kept.recommendedModelId).toBe(rec.id);
    expect(kept.savings.downgrade).toBe(0);
  });

  it('keeps "must stay frontier" workloads on tier-1 models', () => {
    const r = analyseLine(line({ modelId: "claude-fable-5-2", quality: "frontier" }));
    expect(tierFor(r.recommendedModelId, "chat")).toBe(1);
  });

  it("does not double-count levers: savings add up exactly and caching is priced on the new model", () => {
    const l = line({ cachedPrefixShare: 0.8, batchableShare: 0.5, requestsPerMonth: 40_000 });
    const r = analyseLine(l);
    const s = r.savings;
    const total = s.downgrade + s.routing + s.caching + s.batch + s.committed;
    expect(total).toBeCloseTo(r.currentMonthly - r.withMeterlineMonthly, 6);
    for (const v of Object.values(s)) expect(v).toBeGreaterThanOrEqual(-1e-9);

    expect(r.recommendedModelId).not.toBe(l.modelId);
    const rec = getModel(r.recommendedModelId);
    const cur = getModel(l.modelId);
    const cachingOnRec = monthlyCost(rec, l, none) - monthlyCost(rec, l, { cache: true, batch: false });
    const cachingOnCurrent = monthlyCost(cur, l, none) - monthlyCost(cur, l, { cache: true, batch: false });
    expect(s.caching).toBeCloseTo(cachingOnRec, 6);
    // The naive approach (caching on the model being replaced) would overstate savings.
    expect(cachingOnCurrent).toBeGreaterThan(s.caching);
  });

  it("only caches prefixes above the minimum size and only where a cache price exists", () => {
    const small = line({ inputTokens: 1_000, cachedPrefixShare: 0.9 }); // 900-token prefix
    const m = getModel("gpt-6.2-sol");
    expect(monthlyCost(m, small, { cache: true, batch: false })).toBeCloseTo(monthlyCost(m, small, none), 9);
    expect(ASSUMPTIONS.minCacheablePrefixTokens).toBeGreaterThan(900);

    const big = line({ inputTokens: 10_000, cachedPrefixShare: 0.9 });
    const noCachePrice = getModel("mistral-small-4");
    expect(noCachePrice.cacheRead).toBeNull();
    expect(monthlyCost(noCachePrice, big, { cache: true, batch: false })).toBeCloseTo(
      monthlyCost(noCachePrice, big, none),
      9,
    );
    expect(monthlyCost(m, big, { cache: true, batch: false })).toBeLessThan(monthlyCost(m, big, none));
  });

  it("does not stack Groq batch and caching discounts", () => {
    const l = line({ modelId: "groq-gpt-oss-120b", inputTokens: 10_000, cachedPrefixShare: 1, batchableShare: 1 });
    const m = getModel("groq-gpt-oss-120b");
    const both = monthlyCost(m, l, { cache: true, batch: true });
    const batchOnly = monthlyCost(m, l, { cache: false, batch: true });
    const cacheOnly = monthlyCost(m, l, { cache: true, batch: false });
    expect(both).toBeCloseTo(Math.min(batchOnly, cacheOnly), 9);

    const stacking = getModel("gpt-6.2-sol");
    const sl = { ...l, modelId: stacking.id };
    expect(monthlyCost(stacking, sl, { cache: true, batch: true })).toBeLessThan(
      Math.min(monthlyCost(stacking, sl, { cache: false, batch: true }), monthlyCost(stacking, sl, { cache: true, batch: false })),
    );
  });

  it("routes a share of easy requests only when the model is kept", () => {
    const r = analyseLine(line({ modelId: "claude-sonnet-5-5", quality: "frontier", taskType: "chat" }));
    // Sonnet is the cheapest tier-1 model for chat, so it is kept and routing kicks in.
    expect(r.recommendedModelId).toBe("claude-sonnet-5-5");
    expect(r.routing).not.toBeNull();
    expect(r.routing!.share).toBe(ASSUMPTIONS.routableShare.chat);
    expect(r.savings.routing).toBeGreaterThan(0);
    const downgraded = analyseLine(base);
    expect(downgraded.routing).toBeNull();
    expect(downgraded.savings.routing).toBe(0);
  });

  it("never recommends tiny models for agentic work", () => {
    for (const m of eligibleModels("agentic", "cheapest")) {
      expect(["ministral-3-3b", "groq-gpt-oss-20b"]).not.toContain(m.id);
    }
  });

  it("is honest about small savings and highlights Meterline for large ones", () => {
    const tiny = analyseWorkload({ lines: [line({ modelId: "gpt-6-luna", requestsPerMonth: 1_000 })] });
    expect(tiny.verdict).toBe("efficient");
    expect(tiny.monthlySavings).toBeLessThan(ASSUMPTIONS.efficientBelowUsd);

    const big = analyseWorkload({ lines: [line({ requestsPerMonth: 1_000_000 })] });
    expect(big.verdict).toBe("meterline");
    expect(big.annualSavings).toBeCloseTo(big.monthlySavings * 12, 6);
  });
});

describe("engine honesty", () => {
  it("never claims a model below the quality bar is good enough", () => {
    // Haiku is tier 3 for code generation, below the "good enough" bar (tier 2),
    // and every model that meets the bar is more expensive.
    const r = analyseLine(line({ modelId: "claude-haiku-5-5", taskType: "codegen", requestsPerMonth: 40_000 }));
    expect(r.belowQualityBar).toBe(true);
    expect(r.reason).toContain("below");
    expect(r.reason).not.toContain("already the cheapest model that meets your bar");
  });
});

describe("result wording", () => {
  it("gives both the list price and the optimised price when caching or batch help", () => {
    const r = analyseLine(line({ cachedPrefixShare: 0.6, batchableShare: 0.2 }));
    expect(r.recommendedModelId).not.toBe("gpt-6.3-astra");
    expect(r.reason).toContain("at list price");
    // The recommended model (DeepSeek) has no batch discount, so only caching is named.
    expect(r.reason).toContain("with caching.");
    expect(r.reason).not.toContain("batch");
  });
});
