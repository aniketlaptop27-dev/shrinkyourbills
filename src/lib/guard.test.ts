import { beforeEach, describe, expect, it } from "vitest";
import { checkIntakeAllowed, DAILY_CALL_CAP, PER_IP_PER_HOUR, resetGuard } from "./guard";

describe("intake guard", () => {
  beforeEach(() => resetGuard());

  it("limits each IP per hour and frees it after an hour", () => {
    const t = Date.UTC(2026, 11, 22, 10);
    for (let i = 0; i < PER_IP_PER_HOUR; i++) expect(checkIntakeAllowed("1.1.1.1", t).ok).toBe(true);
    expect(checkIntakeAllowed("1.1.1.1", t)).toMatchObject({ ok: false, status: 429 });
    expect(checkIntakeAllowed("2.2.2.2", t).ok).toBe(true);
    expect(checkIntakeAllowed("1.1.1.1", t + 61 * 60 * 1000).ok).toBe(true);
  });

  it("stops all calls at the daily cap and resets the next UTC day", () => {
    const t = Date.UTC(2026, 11, 22, 10);
    for (let i = 0; i < DAILY_CALL_CAP; i++) checkIntakeAllowed(`ip-${i}`, t);
    expect(checkIntakeAllowed("new-ip", t)).toMatchObject({ ok: false, status: 503 });
    expect(checkIntakeAllowed("new-ip", Date.UTC(2026, 11, 23, 0, 1)).ok).toBe(true);
  });
});
