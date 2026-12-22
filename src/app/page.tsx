import { Suspense } from "react";
import Calculator from "@/components/Calculator";
import { MODELS, PRICING_CHECKED_ON } from "@/lib/pricing";

export default function Home() {
  const providers = new Set(MODELS.map((m) => m.provider)).size;
  return (
    <main className="mx-auto flex w-full max-w-4xl flex-col gap-10 px-4 py-10 sm:px-6 sm:py-14">
      <header className="flex flex-col gap-4">
        <p className="text-sm font-semibold uppercase tracking-widest text-emerald-800">Free LLM cost check</p>
        <h1 className="text-4xl font-bold tracking-tight text-zinc-900 sm:text-5xl">
          Find out what your LLM bill should be.
        </h1>
        <p className="max-w-2xl text-lg text-zinc-700">
          Tell us how you use LLM APIs. We show which cheaper models, caching and batch options would cut your bill,
          with every price linked to its source.
        </p>
        <p className="text-sm text-zinc-600">
          {MODELS.length} models from {providers} providers &middot; prices checked {PRICING_CHECKED_ON} &middot; no
          sign-up needed
        </p>
      </header>

      <Suspense fallback={<CalculatorSkeleton />}>
        <Calculator />
      </Suspense>
    </main>
  );
}

function CalculatorSkeleton() {
  return (
    <div aria-hidden="true" className="flex flex-col gap-6">
      <div className="h-48 rounded-2xl bg-zinc-100" />
      <div className="h-96 rounded-2xl bg-zinc-100" />
    </div>
  );
}
