import { ASSUMPTIONS, monthlyCost, shareOfBill, type LineResult, type Report } from "@/lib/engine";
import { pct, usd } from "@/lib/format";
import { getModel, PRICING_CHECKED_ON, PRICING_SOURCES } from "@/lib/pricing";
import { TIER_LABELS } from "@/lib/tiers";
import LeverChart from "./LeverChart";

export default function Results({ report }: { report: Report }) {
  const savedPct = report.currentMonthly > 0 ? report.monthlySavings / report.currentMonthly : 0;

  return (
    <section aria-labelledby="results-heading" className="flex flex-col gap-8">
      <h2 id="results-heading" className="text-2xl font-semibold tracking-tight">
        Your savings
      </h2>

      <dl className="grid gap-3 sm:grid-cols-3">
        <Stat label="You pay now" value={`${usd(report.currentMonthly)}/mo`} />
        <Stat label="You could pay" value={`${usd(report.optimisedMonthly)}/mo`} sub={`${pct(savedPct)} less`} strong />
        <Stat label="Saved per year" value={usd(report.annualSavings)} sub="on your own, before Meterline" />
      </dl>

      {report.perUser && (
        <p className="rounded-2xl border border-zinc-200 px-4 py-3 text-sm text-zinc-800">
          Cost per active user: <strong>{usd(report.perUser.current)}</strong> a month now,{" "}
          <strong className="text-emerald-800">{usd(report.perUser.optimised)}</strong> after the changes below.
        </p>
      )}

      <Verdict report={report} />

      <div className="rounded-2xl border border-zinc-200 p-4 sm:p-6">
        <h3 className="mb-4 text-lg font-semibold">Where the savings come from</h3>
        <LeverChart savings={report.leverTotals} />
      </div>

      <div className="flex flex-col gap-4">
        <h3 className="text-lg font-semibold">Line by line, most expensive first</h3>
        {report.lines.map((line, i) => (
          <LineBreakdown key={i} line={line} share={shareOfBill(line, report)} />
        ))}
      </div>

      <Assumptions />
    </section>
  );
}

function Stat({ label, value, sub, strong }: { label: string; value: string; sub?: string; strong?: boolean }) {
  return (
    <div className={`rounded-2xl border p-4 ${strong ? "border-emerald-700 bg-emerald-50" : "border-zinc-200"}`}>
      <dt className="text-sm text-zinc-700">{label}</dt>
      <dd className="mt-1 text-2xl font-bold tracking-tight text-zinc-900">{value}</dd>
      {sub && <dd className="text-sm text-zinc-700">{sub}</dd>}
    </div>
  );
}

function Verdict({ report }: { report: Report }) {
  const savedPct = report.currentMonthly > 0 ? report.monthlySavings / report.currentMonthly : 0;
  if (report.verdict === "efficient" && savedPct >= 0.15) {
    // Small bill, but a large share of it can be saved: say both honestly.
    return (
      <div className="rounded-2xl border border-zinc-200 bg-zinc-50 p-4 sm:p-5">
        <p className="font-semibold">
          Your bill is small, so the savings are small too: {usd(report.monthlySavings)} a month ({pct(savedPct)}).
        </p>
        <p className="mt-1 text-sm text-zinc-700">
          Worth switching if it&apos;s a quick change, but probably not worth a big project yet. Prices drop often:
          use &ldquo;Tell me when prices drop&rdquo; below to hear when it&apos;s worth another look.
        </p>
      </div>
    );
  }
  if (report.verdict === "efficient") {
    return (
      <div className="rounded-2xl border border-zinc-200 bg-zinc-50 p-4 sm:p-5">
        <p className="font-semibold">Good news: your setup is already efficient.</p>
        <p className="mt-1 text-sm text-zinc-700">
          We found less than {usd(ASSUMPTIONS.efficientBelowUsd)} a month to save, so we won&apos;t pretend otherwise.
          Prices drop often: use &ldquo;Tell me when prices drop&rdquo; below to hear when that changes.
        </p>
      </div>
    );
  }
  if (report.verdict === "meterline" && report.leverTotals.committed < report.monthlySavings * 0.1) {
    // Big savings that leave a small bill: Meterline's 20% adds little, so say so.
    return (
      <div className="rounded-2xl border border-sky-700 bg-sky-50 p-4 sm:p-5">
        <p className="font-semibold text-sky-950">
          Most of this you can do on your own: {usd(report.monthlySavings)} a month.
        </p>
        <p className="mt-1 text-sm text-sky-950">
          At this size, a Meterline committed-capacity plan would only take {usd(report.leverTotals.committed)}/mo more
          off. It matters most for bills that stay large after optimising.
        </p>
      </div>
    );
  }
  if (report.verdict === "meterline") {
    return (
      <div className="rounded-2xl border border-sky-700 bg-sky-50 p-4 sm:p-5">
        <p className="font-semibold text-sky-950">
          You could save {usd(report.monthlySavings)} a month on your own, and Meterline can take{" "}
          {usd(report.leverTotals.committed)} more off.
        </p>
        <p className="mt-1 text-sm text-sky-950">
          At this size, a Meterline committed-capacity plan cuts another 20% off the optimised bill:{" "}
          {usd(report.withMeterlineMonthly)}/mo in total.
        </p>
      </div>
    );
  }
  return (
    <p className="text-zinc-800">
      You could save <strong>{usd(report.monthlySavings)}</strong> a month. The biggest wins are listed below, with the
      reason for each.
    </p>
  );
}

function LineBreakdown({ line, share }: { line: LineResult; share: number }) {
  const current = getModel(line.currentModelId);
  const rec = getModel(line.recommendedModelId);
  const switched = current.id !== rec.id;
  return (
    <article className="rounded-2xl border border-zinc-200 p-4 sm:p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h4 className="font-semibold">
          {line.label} <span className="font-normal text-zinc-600">&middot; {pct(share)} of your bill</span>
        </h4>
        <p className="text-sm text-zinc-700">
          {usd(line.currentMonthly)}/mo &rarr;{" "}
          <strong className="text-emerald-800">{usd(line.optimisedMonthly)}/mo</strong>
        </p>
      </div>
      <p className="mt-1 text-sm text-zinc-800">
        {current.name}
        {switched ? (
          <>
            {" "}
            &rarr; <strong>{rec.name}</strong>
          </>
        ) : (
          " (keep)"
        )}
        {line.routing && (
          <>
            , routing {pct(line.routing.share)} of easy requests to {getModel(line.routing.targetModelId).name}
          </>
        )}
      </p>
      <p className="mt-2 text-sm text-zinc-700">{line.reason}</p>
      {line.belowQualityBar && (
        <p className="mt-2 text-sm font-medium text-amber-900">
          Heads up: your current model is below the quality bar you picked for this task.
        </p>
      )}
      {(switched || line.routing) && (
        <p className="mt-2 text-sm text-zinc-700">
          Before switching everything, check your prompts still work on the new model, then try it on 5&ndash;10% of
          traffic and compare the outputs.
        </p>
      )}
      <ShowTheMaths line={line} />
      {line.topOptions.length > 0 && (
        <details className="mt-3 text-sm">
          <summary className="cursor-pointer font-medium text-zinc-800">Top {line.topOptions.length} options</summary>
          <ol className="mt-2 flex flex-col gap-2">
            {line.topOptions.map((o) => (
              <li key={o.modelId} className="rounded-lg bg-zinc-50 px-3 py-2">
                <span className="font-medium">{o.name}</span> &middot; {TIER_LABELS[o.tier]} &middot; {usd(o.monthlyCost)}/mo
                <br />
                <span className="text-zinc-700">{o.tradeoff}</span>
              </li>
            ))}
          </ol>
        </details>
      )}
    </article>
  );
}

function Assumptions() {
  const r = ASSUMPTIONS.routableShare;
  return (
    <details className="rounded-2xl border border-zinc-200 p-4 text-sm sm:p-5">
      <summary className="cursor-pointer font-semibold">Assumptions behind these numbers</summary>
      <ul className="mt-3 flex list-disc flex-col gap-1 pl-5 text-zinc-700">
        <li>
          List prices checked on {PRICING_CHECKED_ON} on each provider&apos;s official page:{" "}
          {PRICING_SOURCES.map((s, i) => (
            <span key={s.provider}>
              {i > 0 && ", "}
              <SourceLink url={s.url} label={s.label} />
            </span>
          ))}
          .
        </li>
        <li>
          Caching: {pct(ASSUMPTIONS.cacheHitRate)} of the repeated prefix is read from cache; only prefixes of{" "}
          {ASSUMPTIONS.minCacheablePrefixTokens.toLocaleString("en-US")}+ tokens are cached.
        </li>
        <li>
          Routing (only when you keep your model): chat {pct(r.chat)}, classification {pct(r.classification)},
          summarisation {pct(r.summarisation)}, code {pct(r.codegen)}, RAG {pct(r.rag)}, agentic {pct(r.agentic)} of
          requests treated as easy. These are conservative guesses.
        </li>
        <li>Batch discounts as published; Groq&apos;s batch and cache discounts don&apos;t combine; DeepSeek at peak prices.</li>
        <li>Meterline&apos;s committed discount is a flat {pct(ASSUMPTIONS.committedDiscount)}, shown separately.</li>
        <li>
          Quality tiers come from public benchmarks
          {REPO_URL ? (
            <>
              {" "}
              (see <SourceLink url={`${REPO_URL}/blob/main/MODEL_TIERS.md`} label="MODEL_TIERS.md" />)
            </>
          ) : null}
          . Test a cheaper model on your own prompts first.
        </li>
      </ul>
    </details>
  );
}

/** Every number behind a line's estimate, so it can be checked rather than trusted (customer conversation 1). */
function ShowTheMaths({ line }: { line: LineResult }) {
  const l = line.input;
  const m = getModel(line.currentModelId);
  const n = (x: number) => x.toLocaleString("en-US");
  const perMillion = (x: number) => `$${x.toLocaleString("en-US", { maximumFractionDigits: 3 })}`;
  const inputCost = (l.requestsPerMonth * l.inputTokens * m.input) / 1_000_000;
  const outputCost = (l.requestsPerMonth * l.outputTokens * m.output) / 1_000_000;
  const listTotal = monthlyCost(m, l, { cache: false, batch: false });
  const prefix = Math.round(l.cachedPrefixShare * l.inputTokens);

  return (
    <details className="mt-3 text-sm">
      <summary className="cursor-pointer font-medium text-zinc-800">Show the maths</summary>
      <ul className="mt-2 flex flex-col gap-1 rounded-lg bg-zinc-50 px-3 py-2 tabular-nums text-zinc-800">
        <li>
          Input: {n(l.requestsPerMonth)} requests &times; {n(l.inputTokens)} tokens &times; {perMillion(m.input)} per 1M ={" "}
          {usd(inputCost)}
        </li>
        <li>
          Output: {n(l.requestsPerMonth)} requests &times; {n(l.outputTokens)} tokens &times; {perMillion(m.output)} per 1M ={" "}
          {usd(outputCost)}
        </li>
        <li>
          Current cost at list price ({m.name}): <strong>{usd(listTotal)}/mo</strong>
        </li>
        <li>
          Repeated prefix: {n(prefix)} tokens per request
          {m.cacheRead === null
            ? " (no published cache price for this model)"
            : prefix < ASSUMPTIONS.minCacheablePrefixTokens
              ? ` (under ${n(ASSUMPTIONS.minCacheablePrefixTokens)}, so not cached)`
              : `, ${pct(ASSUMPTIONS.cacheHitRate)} read from cache at ${perMillion(m.cacheRead)} per 1M`}
        </li>
        <li>
          Can wait 24h: {pct(l.batchableShare)} of requests
          {m.batchDiscount > 0 ? `, batch discount ${pct(m.batchDiscount)}` : " (no batch discount for this model)"}
        </li>
        <li>
          Savings by lever: model {usd(line.savings.downgrade)}, routing {usd(line.savings.routing)}, caching{" "}
          {usd(line.savings.caching)}, batch {usd(line.savings.batch)} = {usd(line.currentMonthly - line.optimisedMonthly)}/mo
        </li>
      </ul>
      <p className="mt-2 text-xs text-zinc-600">
        Prices per 1M tokens from <SourceLink url={m.sourceUrl} />. Token counts are yours; we can&apos;t see how a
        provider counts them, so compare these numbers with your own usage dashboard.
      </p>
    </details>
  );
}

/** Public GitHub repo, for links to the docs behind the numbers. Set NEXT_PUBLIC_REPO_URL in Vercel. */
const REPO_URL = (process.env.NEXT_PUBLIC_REPO_URL ?? "").replace(/\/$/, "");

function SourceLink({ url, label }: { url: string; label?: string }) {
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className="font-medium text-emerald-800 underline underline-offset-2"
    >
      {label ?? url.replace(/^https?:\/\//, "")}
    </a>
  );
}
