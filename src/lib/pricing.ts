/**
 * Published list prices for every model the engine knows about.
 *
 * All prices are USD per 1M tokens, standard (synchronous) tier, short-context
 * rates. Every entry links to the official page it was taken from; the same
 * list, with check dates, lives in PRICING_SOURCES.md.
 *
 * Conventions:
 * - `cacheRead` is the price for an input token served from the prompt cache.
 *   `null` means the provider does not publish a cache price for that model,
 *   so the engine will not offer caching savings for it.
 * - `cacheWrite` is the price to write a token into the cache (Anthropic charges
 *   extra for this; most others do not, in which case it equals `input`).
 * - `batchDiscount` is the fraction taken off input and output for batch jobs
 *   (0.5 = 50% off). `0` means no published batch discount.
 * - `cacheAndBatchStack` is false where the provider says the two discounts
 *   do not combine (Groq documents this explicitly).
 */

export const PROVIDERS = [
  "openai",
  "anthropic",
  "google",
  "mistral",
  "deepseek",
  "groq",
] as const;
export type Provider = (typeof PROVIDERS)[number];

export const PROVIDER_LABELS: Record<Provider, string> = {
  openai: "OpenAI",
  anthropic: "Anthropic",
  google: "Google",
  mistral: "Mistral",
  deepseek: "DeepSeek",
  groq: "Groq (open-weight)",
};

/** Size class within a provider's own line-up (not a quality judgement). */
export type SizeClass = "flagship" | "mid" | "small";

export interface ModelPrice {
  id: string;
  provider: Provider;
  name: string;
  sizeClass: SizeClass;
  input: number;
  output: number;
  cacheRead: number | null;
  cacheWrite: number | null;
  batchDiscount: number;
  cacheAndBatchStack: boolean;
  /** True for open-weight models served by a hosted provider. */
  openWeight: boolean;
  sourceUrl: string;
}

export const PRICING_CHECKED_ON = "2026-12-20";

const SRC = {
  openai: "https://developers.openai.com/api/docs/pricing",
  anthropic: "https://claude.com/pricing",
  google: "https://ai.google.dev/gemini-api/docs/pricing",
  mistral: "https://docs.mistral.ai/inference/pricing",
  deepseek: "https://api-docs.deepseek.com/quick_start/pricing",
  groq: "https://console.groq.com/docs/models",
} as const;

export const MODELS: readonly ModelPrice[] = [
  // OpenAI: batch tier is exactly half of standard on the pricing page.
  { id: "gpt-6.3-astra", provider: "openai", name: "GPT-6.3 Astra", sizeClass: "flagship", input: 8, output: 40, cacheRead: 0.4, cacheWrite: 8, batchDiscount: 0.5, cacheAndBatchStack: true, openWeight: false, sourceUrl: SRC.openai },
  { id: "gpt-6.2-sol", provider: "openai", name: "GPT-6.2 Sol", sizeClass: "mid", input: 2, output: 10, cacheRead: 0.1, cacheWrite: 2, batchDiscount: 0.5, cacheAndBatchStack: true, openWeight: false, sourceUrl: SRC.openai },
  { id: "gpt-6.1-terra", provider: "openai", name: "GPT-6.1 Terra", sizeClass: "mid", input: 1, output: 5, cacheRead: 0.05, cacheWrite: 1, batchDiscount: 0.5, cacheAndBatchStack: true, openWeight: false, sourceUrl: SRC.openai },
  { id: "gpt-6-luna", provider: "openai", name: "GPT-6 Luna", sizeClass: "small", input: 0.1, output: 0.5, cacheRead: 0.01, cacheWrite: 0.1, batchDiscount: 0.5, cacheAndBatchStack: true, openWeight: false, sourceUrl: SRC.openai },

  // Anthropic: cache write is the 5-minute TTL price. Haiku uses the <=100K-token prompt rate.
  { id: "claude-fable-5-2", provider: "anthropic", name: "Claude Fable 5.2", sizeClass: "flagship", input: 8, output: 40, cacheRead: 0.2, cacheWrite: 10, batchDiscount: 0.5, cacheAndBatchStack: true, openWeight: false, sourceUrl: SRC.anthropic },
  { id: "claude-opus-5-5", provider: "anthropic", name: "Claude Opus 5.5", sizeClass: "flagship", input: 4, output: 20, cacheRead: 0.2, cacheWrite: 5, batchDiscount: 0.5, cacheAndBatchStack: true, openWeight: false, sourceUrl: SRC.anthropic },
  { id: "claude-sonnet-5-5", provider: "anthropic", name: "Claude Sonnet 5.5", sizeClass: "mid", input: 2, output: 10, cacheRead: 0.1, cacheWrite: 2.5, batchDiscount: 0.5, cacheAndBatchStack: true, openWeight: false, sourceUrl: SRC.anthropic },
  { id: "claude-haiku-5-5", provider: "anthropic", name: "Claude Haiku 5.5", sizeClass: "small", input: 0.1, output: 0.5, cacheRead: 0.01, cacheWrite: 0.125, batchDiscount: 0.5, cacheAndBatchStack: true, openWeight: false, sourceUrl: SRC.anthropic },

  // Google: <=200K-token prompt rates. Context-cache storage ($/1M tokens/hour) is ignored; see PRICING_SOURCES.md.
  { id: "gemini-3.1-pro-preview", provider: "google", name: "Gemini 3.1 Pro (preview)", sizeClass: "flagship", input: 2, output: 12, cacheRead: 0.2, cacheWrite: 2, batchDiscount: 0.5, cacheAndBatchStack: true, openWeight: false, sourceUrl: SRC.google },
  { id: "gemini-3.5-flash", provider: "google", name: "Gemini 3.5 Flash", sizeClass: "mid", input: 1.5, output: 9, cacheRead: 0.15, cacheWrite: 1.5, batchDiscount: 0.5, cacheAndBatchStack: true, openWeight: false, sourceUrl: SRC.google },
  { id: "gemini-3.1-flash-lite", provider: "google", name: "Gemini 3.1 Flash-Lite", sizeClass: "small", input: 0.25, output: 1.5, cacheRead: 0.025, cacheWrite: 0.25, batchDiscount: 0.5, cacheAndBatchStack: true, openWeight: false, sourceUrl: SRC.google },

  // Mistral: only Mistral Large 4 lists a cached-input price. Batch is 50% off (docs.mistral.ai/capabilities/batch).
  { id: "mistral-large-4", provider: "mistral", name: "Mistral Large 4", sizeClass: "flagship", input: 0.7, output: 2.1, cacheRead: 0.07, cacheWrite: 0.7, batchDiscount: 0.5, cacheAndBatchStack: true, openWeight: false, sourceUrl: SRC.mistral },
  { id: "mistral-small-4", provider: "mistral", name: "Mistral Small 4", sizeClass: "mid", input: 0.15, output: 0.6, cacheRead: null, cacheWrite: null, batchDiscount: 0.5, cacheAndBatchStack: true, openWeight: false, sourceUrl: SRC.mistral },
  { id: "ministral-3-3b", provider: "mistral", name: "Ministral 3 (3B)", sizeClass: "small", input: 0.1, output: 0.1, cacheRead: null, cacheWrite: null, batchDiscount: 0.5, cacheAndBatchStack: true, openWeight: false, sourceUrl: SRC.mistral },

  // DeepSeek: peak-hour rates (the conservative case; off-peak is half). Cache-hit input is the cache read price.
  // DeepSeek publishes only two chat models, so there is no separate mid tier.
  { id: "deepseek-v4-pro", provider: "deepseek", name: "DeepSeek V4 Pro", sizeClass: "flagship", input: 1.32, output: 3.96, cacheRead: 0.044, cacheWrite: 1.32, batchDiscount: 0, cacheAndBatchStack: true, openWeight: false, sourceUrl: SRC.deepseek },
  { id: "deepseek-flash", provider: "deepseek", name: "DeepSeek V4.1 Flash", sizeClass: "small", input: 0.3, output: 1.2, cacheRead: 0.006, cacheWrite: 0.3, batchDiscount: 0, cacheAndBatchStack: true, openWeight: false, sourceUrl: SRC.deepseek },

  // Groq (open-weight gpt-oss models). Cached input is 50% off; batch is 50% off; they do not stack.
  { id: "groq-gpt-oss-120b", provider: "groq", name: "gpt-oss-120b on Groq", sizeClass: "flagship", input: 0.33, output: 0.71, cacheRead: 0.165, cacheWrite: 0.33, batchDiscount: 0.5, cacheAndBatchStack: false, openWeight: true, sourceUrl: SRC.groq },
  { id: "groq-gpt-oss-20b", provider: "groq", name: "gpt-oss-20b on Groq", sizeClass: "small", input: 0.17, output: 0.36, cacheRead: 0.085, cacheWrite: 0.17, batchDiscount: 0.5, cacheAndBatchStack: false, openWeight: true, sourceUrl: SRC.groq },
];

const BY_ID = new Map(MODELS.map((m) => [m.id, m]));

export function getModel(id: string): ModelPrice {
  const m = BY_ID.get(id);
  if (!m) throw new Error(`Unknown model id: ${id}`);
  return m;
}

export function modelsFor(provider: Provider): ModelPrice[] {
  return MODELS.filter((m) => m.provider === provider);
}

/** One official pricing page per provider, for the source links in the results. */
export const PRICING_SOURCES: { provider: Provider; label: string; url: string }[] = PROVIDERS.map((p) => ({
  provider: p,
  label: PROVIDER_LABELS[p],
  url: MODELS.find((m) => m.provider === p)!.sourceUrl,
}));
