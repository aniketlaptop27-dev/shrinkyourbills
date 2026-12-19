import { MODELS, PRICING_CHECKED_ON } from "@/lib/pricing";

// Day 1 placeholder: proves the deploy pipeline and the price catalog work.
// The workload form and results page replace this on Days 2-3.
export default function Home() {
  const providers = new Set(MODELS.map((m) => m.provider)).size;
  return (
    <main className="mx-auto flex min-h-screen max-w-3xl flex-col justify-center gap-6 px-6 py-16">
      <p className="text-sm font-medium uppercase tracking-widest text-emerald-700">ShrinkYourBills · coming soon</p>
      <h1 className="text-4xl font-bold tracking-tight text-zinc-900 sm:text-5xl">
        Find out what your LLM bill should be.
      </h1>
      <p className="text-lg text-zinc-700">
        Describe your workload and see which cheaper models, caching and batch options would cut your API spend,
        with every price linked to its source.
      </p>
      <p className="text-sm text-zinc-600">
        Tracking {MODELS.length} models from {providers} providers. Prices checked {PRICING_CHECKED_ON}.
      </p>
    </main>
  );
}
