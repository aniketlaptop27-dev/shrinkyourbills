import type { LeverSavings } from "@/lib/engine";
import { usd } from "@/lib/format";

export const LEVERS: { key: keyof LeverSavings; label: string; note: string }[] = [
  { key: "downgrade", label: "Cheaper model", note: "Cheapest model that meets your quality bar" },
  { key: "routing", label: "Routing", note: "Easy requests sent to a cheaper model" },
  { key: "caching", label: "Prompt caching", note: "Repeated part of each prompt billed at the cache price" },
  { key: "batch", label: "Batch pricing", note: "Requests that can wait run at the batch discount" },
  { key: "committed", label: "Meterline committed", note: "Flat 20% off with a Meterline commitment" },
];

/**
 * Horizontal bars, one per lever, in the order the engine applies them.
 * Plain HTML and CSS (no chart library), so it is light, readable on phones,
 * and screen readers get the numbers as a normal list.
 */
export default function LeverChart({ savings }: { savings: LeverSavings }) {
  const max = Math.max(...LEVERS.map((l) => savings[l.key]), 1);

  return (
    <figure className="flex flex-col gap-4">
      <ol className="flex flex-col gap-4">
        {LEVERS.map((l, i) => {
          const v = savings[l.key];
          const width = v > 0 ? Math.max((v / max) * 100, 1.5) : 0;
          return (
            <li key={l.key} className="flex flex-col gap-1">
              <div className="flex items-baseline justify-between gap-3 text-sm">
                <span className="font-medium text-zinc-900">
                  {i + 1}. {l.label}
                </span>
                <span className="font-semibold tabular-nums text-zinc-900">{usd(v)}/mo</span>
              </div>
              <div className="h-3 w-full rounded-full bg-zinc-100" aria-hidden="true">
                <div
                  className={`h-3 rounded-full ${l.key === "committed" ? "bg-sky-700" : "bg-emerald-700"}`}
                  style={{ width: `${width}%` }}
                />
              </div>
              <span className="text-xs text-zinc-600">{l.note}</span>
            </li>
          );
        })}
      </ol>
      <figcaption className="text-xs text-zinc-600">
        Monthly savings from each lever, in the order applied. Each is measured on what is left after the ones above
        it, so they add up to the total without double-counting.
      </figcaption>
    </figure>
  );
}
