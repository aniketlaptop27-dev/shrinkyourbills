import { describe, expect, it } from "vitest";
import { MODELS, PROVIDERS, getModel, modelsFor } from "./pricing";

describe("pricing catalog", () => {
  it("covers all six required providers, each with a flagship and a small model", () => {
    for (const p of PROVIDERS) {
      const classes = modelsFor(p).map((m) => m.sizeClass);
      expect(classes, p).toContain("flagship");
      expect(classes, p).toContain("small");
    }
  });

  it("includes at least one open-weight model on a hosted provider", () => {
    expect(MODELS.some((m) => m.openWeight)).toBe(true);
  });

  it("has sane prices: positive, cache read cheaper than input, discount in [0,1)", () => {
    for (const m of MODELS) {
      expect(m.input, m.id).toBeGreaterThan(0);
      expect(m.output, m.id).toBeGreaterThan(0);
      if (m.cacheRead !== null) expect(m.cacheRead, m.id).toBeLessThan(m.input);
      expect(m.batchDiscount, m.id).toBeGreaterThanOrEqual(0);
      expect(m.batchDiscount, m.id).toBeLessThan(1);
      expect(m.sourceUrl, m.id).toMatch(/^https:\/\//);
    }
  });

  it("has unique ids and throws on unknown ones", () => {
    expect(new Set(MODELS.map((m) => m.id)).size).toBe(MODELS.length);
    expect(() => getModel("not-a-model")).toThrow();
  });
});
