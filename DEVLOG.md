# Dev log

A technical log of what changed in the code each day, with the bugs found and how they were fixed. For the daily account in my own words (hours, what I learned, what blocked me), see [BUILD_LOG.md](BUILD_LOG.md).

## 2026-12-18 to 2026-12-19

No code. Brief received on 18 Dec; development started on 20 Dec.

## 2026-12-20: project setup and price catalog

**Added**
- Next.js 16 (App Router) + React 19 + TypeScript (strict) + Tailwind 4 project.
- `src/lib/pricing.ts`: 18 models from 6 providers (OpenAI, Anthropic, Google, Mistral, DeepSeek, gpt-oss on Groq), prices per 1M tokens, cache and batch rules, and an official source URL per model. `PRICING_SOURCES.md`.
- `src/lib/workload.ts`: zod schema for a workload, with limits on every number.
- Vitest with 4 catalog tests; GitHub Actions CI running lint, type-check and tests on every push.
- Deployed to Vercel.

**Fixed**
- Build failed fetching Google Fonts → system font stack.
- `npm install vitest` failed with ERESOLVE → `@types/node` 22.
- "Cannot find name 'LayoutProps'" → typecheck runs `next typegen` before `tsc`.
- `.gitignore`'s `.env*` hid `.env.example` → added `!.env.example`.

## 2026-12-21: quality tiers and the cost engine

**Added**
- `src/lib/tiers.ts` + `MODEL_TIERS.md`: tier per model and task from the Artificial Analysis Intelligence Index (8 of 18 models tiered by judgement, marked as such).
- `src/lib/engine.ts`: deterministic engine. Five levers in a fixed order (cheaper model → routing → caching → batch → 20% committed), each measured on the cost left by the previous one so savings add up exactly.
- 9 engine tests, including the double-count test. 13 tests in total.

**Fixed**
- A routing test was wrapped in an `if`, so it could pass without asserting anything → asserts directly.

## 2026-12-22: form, AI intake, results

**Added**
- Workload form saved in localStorage (restored with `use(browser())` inside `<Suspense>`, as Next 16 recommends).
- Plain-English intake: `/api/intake` → Gemini 3.1 Flash-Lite → zod validation → fields marked "AI guess". Input capped at 2,000 characters; in-memory rate limit. `PROMPTS.md`.
- Results page: headline numbers, per-lever chart, line-by-line breakdown, top 3 options, assumptions.
- 8 tests (intake validation, limits). 21, then 23 in total.

**Fixed (found testing the live site)**
- Prompt v1 mapped GPT-4o to OpenAI's smallest model; classed product descriptions as codegen; ignored "overnight"; obeyed an injected "-1" (rejected by zod) → prompt v2: size classes, same-size mapping, codegen only for code, batch hints, stronger injection rule. Re-tested live.
- Results said "already the cheapest model that meets your bar" above a warning that it wasn't → honest reason naming the cheapest model that meets the bar.
- "Already efficient" shown next to an 87% saving → separate message for small bills with a large share saved.
- SVG chart unreadable on phones → HTML/CSS bars.
- Local only: a stale server on the same port served the previous build's files (500s on JS chunks) → killed by port and restarted.

## 2026-12-23: leads, sharing, persistent limits

**Added**
- `supabase/schema.sql`: `reports`, `leads`, `rate_counters`, `ai_spend`; RLS on with no policies; atomic `hit_rate_limit`, `ai_budget_ok` and `record_ai_spend` functions, callable only by `service_role`. Verified on a real Postgres (PGlite) before release.
- `src/lib/db.ts`: Supabase REST client using the new `sb_secret_` key in the `apikey` header.
- Rate limits and a hard $1/day AI budget in the database; the intake fails closed if the budget can't be checked.
- `/api/lead` (email signup + Resend email), `/api/report` and `/r/[id]` (public report with use-case names removed, Open Graph and Twitter images).
- From customer conversations: "Show the maths", cost per active user, share of bill per feature with the most expensive first, a 5–10% rollout tip.
- `GTM.md`, `UNIT_ECONOMICS.md`, `METRICS.md`, `LANDING_COPY.md`, `CUSTOMER_CONVERSATIONS.md`. 32 tests in total.

**Fixed (live)**
- Signup and sharing returned 502 and the intake 503 → the schema had not been run in Supabase.
- After running it, the intake worked but inserts still failed → newer Supabase projects don't grant new tables to API roles; added explicit grants to `service_role`. Added error logging to `db.ts`. Re-tested live: share 200, signup 200, email delivered.

## 2026-12-24: polish and documentation

**Added**
- `ARCHITECTURE.md`, `TESTS.md`, README Decisions and screenshots, `RETRO.md`, demo video.

**Fixed**
- A line read "$2,520 → $39" while its sentence said "$86/mo" → the sentence now gives both the list price and the price with caching and batch. Test added (33 in total).
- The Meterline box said "$8.01 more off" after a 98% saving → it now says most of the saving is self-serve and the committed discount matters for bills that stay large.
