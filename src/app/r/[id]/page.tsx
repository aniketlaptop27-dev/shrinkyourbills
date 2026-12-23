import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import Results from "@/components/Results";
import { analyseWorkload } from "@/lib/engine";
import { pct, usd } from "@/lib/format";
import { loadReport } from "@/lib/reports";
import { REPORT_ID } from "@/lib/share";

export async function generateMetadata({ params }: PageProps<"/r/[id]">): Promise<Metadata> {
  const { id } = await params;
  const base: Metadata = {
    title: "Shared LLM cost report · ShrinkYourBills",
    description: "See how much this LLM API bill could drop with cheaper models, caching and batch pricing.",
    robots: { index: false },
  };
  if (!REPORT_ID.safeParse(id).success) return base;
  try {
    const saved = await loadReport(id);
    if (!saved) return base;
    const r = analyseWorkload(saved.workload);
    const share = r.currentMonthly > 0 ? r.monthlySavings / r.currentMonthly : 0;
    const description = `${usd(r.currentMonthly)}/mo now, ${usd(r.optimisedMonthly)}/mo optimised (${pct(share)} less). Check your own LLM bill for free.`;
    return {
      ...base,
      description,
      openGraph: { title: base.title as string, description, type: "website" },
      twitter: { card: "summary_large_image", title: base.title as string, description },
    };
  } catch {
    return base;
  }
}

export default function SharedReportPage({ params }: PageProps<"/r/[id]">) {
  return (
    <main className="mx-auto flex w-full max-w-4xl flex-col gap-8 px-4 py-10 sm:px-6 sm:py-14">
      <Suspense fallback={<div aria-hidden="true" className="h-96 rounded-2xl bg-zinc-100" />}>
        {params.then(({ id }) => (
          <SharedReport id={id} />
        ))}
      </Suspense>
    </main>
  );
}

async function SharedReport({ id }: { id: string }) {
  if (!REPORT_ID.safeParse(id).success) notFound();
  const saved = await loadReport(id).catch(() => null);
  if (!saved) notFound();
  const report = analyseWorkload(saved.workload);
  const created = new Date(saved.createdAt).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

  return (
    <>
      <header className="flex flex-col gap-3">
        <p className="text-sm font-semibold uppercase tracking-widest text-emerald-800">Shared report</p>
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">An LLM bill, checked by ShrinkYourBills</h1>
        <p className="text-sm text-zinc-600">
          Shared on {created}. Use-case names are removed; numbers are recalculated with today&apos;s list prices.
        </p>
        <Link
          href="/"
          className="self-start rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800"
        >
          Check your own bill
        </Link>
      </header>
      <Results report={report} />
    </>
  );
}
