import { describe, expect, it } from "vitest";
import { buildEmail } from "./email";
import { analyseWorkload, shareOfBill } from "./engine";
import { checkLimit, hashIp, intakeCostUsd } from "./limits";
import { LeadRequestSchema, stripForSharing } from "./share";
import { emptyLine, type Workload } from "./workload";

const workload: Workload = {
  lines: [
    { ...emptyLine(), label: "Acme Corp support bot", requestsPerMonth: 10_000 },
    { ...emptyLine(), label: "Client X summaries", modelId: "gpt-6.3-astra", requestsPerMonth: 50_000 },
  ],
  activeUsers: 2_000,
};

describe("sharing and leads", () => {
  it("strips use-case names before a report is shared", () => {
    const clean = stripForSharing(workload);
    expect(clean.lines.map((l) => l.label)).toEqual(["Use case 1", "Use case 2"]);
    expect(JSON.stringify(clean)).not.toMatch(/Acme|Client X/);
    expect(clean.lines[1].requestsPerMonth).toBe(50_000);
  });

  it("accepts a valid lead, normalises the email and rejects bad ones", () => {
    const ok = LeadRequestSchema.safeParse({ email: "  Dev@Example.COM ", kind: "report", workload });
    expect(ok.success && ok.data.email).toBe("dev@example.com");
    expect(LeadRequestSchema.safeParse({ email: "not-an-email", kind: "report", workload }).success).toBe(false);
    expect(LeadRequestSchema.safeParse({ email: "a@b.co", kind: "spam", workload }).success).toBe(false);
  });

  it("builds an email with the real numbers and the share link", () => {
    const r = analyseWorkload(workload);
    const mail = buildEmail("report", r, "https://example.com/r/1");
    expect(mail.text).toContain("https://example.com/r/1");
    expect(mail.subject).toContain("/month");
  });
});

describe("results from customer conversations", () => {
  it("orders lines by cost and gives shares that add up to 100%", () => {
    const r = analyseWorkload(workload);
    expect(r.lines[0].label).toBe("Client X summaries");
    const total = r.lines.reduce((acc, l) => acc + shareOfBill(l, r), 0);
    expect(total).toBeCloseTo(1, 9);
  });

  it("shows cost per active user only when users are given", () => {
    const r = analyseWorkload(workload);
    expect(r.perUser?.current).toBeCloseTo(r.currentMonthly / 2_000, 9);
    expect(r.perUser?.optimised).toBeCloseTo(r.optimisedMonthly / 2_000, 9);
    expect(analyseWorkload({ lines: workload.lines }).perUser).toBeNull();
  });

  it("keeps each line's inputs so the maths can be shown", () => {
    const r = analyseWorkload(workload);
    expect(r.lines.find((l) => l.label === "Acme Corp support bot")?.input.requestsPerMonth).toBe(10_000);
  });
});

describe("limits", () => {
  it("hashes IPs consistently without exposing them", () => {
    expect(hashIp("1.2.3.4")).toBe(hashIp("1.2.3.4"));
    expect(hashIp("1.2.3.4")).not.toContain("1.2.3.4");
    expect(hashIp("1.2.3.4")).not.toBe(hashIp("5.6.7.8"));
  });

  it("prices an intake call at about a tenth of a cent", () => {
    const cost = intakeCostUsd(2_500, 600);
    expect(cost).toBeGreaterThan(0);
    expect(cost).toBeLessThan(0.01);
  });

  it("blocks the sixth lead from one IP within an hour (in-memory fallback)", async () => {
    const req = new Request("https://x.test/api/lead", { headers: { "x-forwarded-for": "9.9.9.9" } });
    const results = [];
    for (let i = 0; i < 6; i++) results.push((await checkLimit("lead", req)).ok);
    expect(results).toEqual([true, true, true, true, true, false]);
  });
});
