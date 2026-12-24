import { ImageResponse } from "next/og";
import { analyseWorkload } from "./engine";
import { pct, usd } from "./format";
import { loadReport } from "./reports";
import { REPORT_ID } from "./share";

export const ogSize = { width: 1200, height: 630 };

/** The homepage's preview card: the generic headline, no report numbers. */
export function renderHomeImage(): ImageResponse {
  return card("Find out what your LLM bill should be", "Free LLM cost check: cheaper models, caching and batch pricing");
}

/** The preview card shown when a report link is shared on LinkedIn, X or WhatsApp. */
export async function renderReportImage(id: string): Promise<ImageResponse> {
  let headline = "See how much you could cut your LLM bill";
  let sub = "Free LLM cost check: cheaper models, caching and batch pricing";

  if (REPORT_ID.safeParse(id).success) {
    try {
      const saved = await loadReport(id);
      if (saved) {
        const r = analyseWorkload(saved.workload);
        const share = r.currentMonthly > 0 ? r.monthlySavings / r.currentMonthly : 0;
        headline =
          r.monthlySavings >= 1
            ? `This LLM bill could drop ${pct(share)}`
            : "This LLM setup is already efficient";
        sub = `${usd(r.currentMonthly)}/mo now → ${usd(r.optimisedMonthly)}/mo · ${usd(r.annualSavings)} saved per year`;
      }
    } catch {
      // Fall back to the generic card.
    }
  }

  return card(headline, sub);
}

function card(headline: string, sub: string): ImageResponse {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 72,
          background: "#ffffff",
          color: "#18181b",
        }}
      >
        <div style={{ display: "flex", fontSize: 34, fontWeight: 700 }}>
          ShrinkYourBills
          <span style={{ fontWeight: 400, color: "#52525b", marginLeft: 12 }}>by Meterline</span>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
          <div style={{ display: "flex", fontSize: 72, fontWeight: 800, color: "#047857", lineHeight: 1.1 }}>
            {headline}
          </div>
          <div style={{ display: "flex", fontSize: 38, color: "#3f3f46" }}>{sub}</div>
        </div>
        <div style={{ display: "flex", fontSize: 28, color: "#52525b" }}>
          Prices from official provider pages · names removed from shared reports
        </div>
      </div>
    ),
    ogSize,
  );
}
