import { describe, expect, it } from "vitest";
import { analyseLine, discountLabel } from "./engine";
import { buildPrompt, INTAKE_PROMPT_VERSION } from "./intake";
import { MODELS, PRICING_SOURCES, PROVIDERS } from "./pricing";
import type { WorkloadLine } from "./workload";

const chatbot: WorkloadLine = {
  label: "Support bot",
  modelId: "gpt-6.3-astra",
  requestsPerMonth: 90000,
  inputTokens: 2000,
  outputTokens: 300,
  taskType: "chat",
  quality: "good-enough",
  cachedPrefixShare: 1,
  batchableShare: 0,
};

describe("day 7 fixes from the live-site test", () => {
  it("names only the discounts that lowered the price", () => {
    expect(discountLabel(48, 1.3)).toBe("caching and batch");
    expect(discountLabel(48, 0)).toBe("caching");
    expect(discountLabel(0, 1.3)).toBe("batch");
    expect(discountLabel(0, 0)).toBe("");
  });

  it("does not mention batch for a line with nothing batchable", () => {
    const r = analyseLine(chatbot);
    expect(r.reason).toContain("with caching.");
    expect(r.reason).not.toContain("batch");
  });

  it("does not mention caching for a line with no repeated prefix", () => {
    const r = analyseLine({ ...chatbot, taskType: "summarisation", cachedPrefixShare: 0, batchableShare: 1 });
    expect(r.reason).not.toContain("caching");
  });

  it("has one https pricing link per provider, matching the models' sources", () => {
    expect(PRICING_SOURCES.map((s) => s.provider)).toEqual([...PROVIDERS]);
    for (const s of PRICING_SOURCES) {
      expect(s.url).toMatch(/^https:\/\//);
      expect(MODELS.some((m) => m.provider === s.provider && m.sourceUrl === s.url)).toBe(true);
    }
  });

  it("intake prompt v3 counts the user's message in inputTokens and keeps chat prefixes below 100%", () => {
    expect(INTAKE_PROMPT_VERSION).toBe("v3");
    const prompt = buildPrompt("x");
    expect(prompt).toContain("inputTokens is EVERYTHING sent per request");
    expect(prompt).toContain("never 1 for chat");
  });
});
