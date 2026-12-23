# ShrinkYourBills

ShrinkYourBills is a free tool from **Meterline** (the fictional company in the brief). It is for engineers and founders who pay for LLM APIs: describe your workload and see what you spend today, which cheaper models meet your quality bar, and how much prompt caching, batch pricing and routing would save. Every price links to the provider's official pricing page. Teams with large bills are pointed to Meterline's committed-capacity discount, which is how the free tool brings Meterline its leads.

**Live:** https://shrinkyourbills.vercel.app/

> Credex / Meterline Round 1 assignment. Screenshots, the demo video and the Decisions section are added on the final day.

## What it does

- **Two ways in:** a form, or a plain-English description that an AI turns into the form for you to review.
- **Deterministic cost engine:** current cost, cheaper model, routing, caching, batch and Meterline's committed discount, applied in a fixed order with no double-counting.
- **Results you can check:** "Show the maths" on every line, each feature's share of the bill, cost per active user, and the top 3 alternatives with trade-offs.
- **Keep or share it:** email the report (or a price-drop alert), or get a public link with names removed and a preview image for LinkedIn, X and WhatsApp.
- **Abuse protection:** per-IP rate limits, input size caps and a hard $1/day AI budget, all held in the database.

## Quick start

```bash
npm install
cp .env.example .env.local   # optional: the app runs without keys, minus AI intake, email and sharing
npm run dev                  # http://localhost:3000
```

Checks (the same ones CI runs on every push to `main`):

```bash
npm run lint
npm run typecheck
npm test
```

## Setup for production

1. **Supabase:** create a project, open SQL Editor, paste `supabase/schema.sql` and run it. It creates the tables, turns on Row Level Security with no public access, and adds the rate-limit and AI-budget functions.
2. **Vercel:** import the repo and add these environment variables:
    - `GEMINI_API_KEY`: Google AI Studio key for the plain-English intake
    - `SUPABASE_URL`: the project URL, e.g. `https://<project-id>.supabase.co`
    - `SUPABASE_SERVICE_ROLE_KEY`: the project's secret key (`sb_secret_…`), server-only
    - `RESEND_API_KEY`: Resend key for transactional email
    - Optional: `GEMINI_MODEL` (default `gemini-3.1-flash-lite`) and `EMAIL_FROM` (see below)

No key is used in browser code: every call to Gemini, Supabase and Resend happens in a server route.

### Email: current limitation

No domain is verified yet, so email is sent from Resend's test sender, which only delivers to the Resend account owner's own address. For any other address the sign-up is still saved and the user gets their report link on screen; the email itself is not delivered. To email everyone: verify a domain in Resend and set `EMAIL_FROM`, e.g. `ShrinkYourBills <reports@yourdomain.com>`. No code change is needed.

## Project layout

- `src/lib/pricing.ts`: every model price, each with its source URL (also in `PRICING_SOURCES.md`)
- `src/lib/workload.ts`: the workload schema (zod), shared by the form, the AI intake and the engine
- `src/lib/tiers.ts`: quality tier per model and task (sources in `MODEL_TIERS.md`)
- `src/lib/engine.ts`: the deterministic cost engine (no AI)
- `src/lib/intake.ts` and `src/lib/gemini.ts`: the intake prompt, the zod check on the AI reply, and the Gemini call (history in `PROMPTS.md`)
- `src/lib/limits.ts`, `src/lib/db.ts`: rate limits, the daily AI budget and the Supabase REST client
- `src/lib/email.ts`, `src/lib/share.ts`, `src/lib/reports.ts`: email, what a shared report contains, saving and loading reports
- `src/app/api/intake`, `src/app/api/lead`, `src/app/api/report`: server routes
- `src/app/r/[id]`: the public report page and its preview images
- `src/components/`: the form, intake box, results, savings chart, email form and share button
- `supabase/schema.sql`: database setup
- `.github/workflows/ci.yml`: lint, type-check and tests on every push to `main`

## Documents

`PRICING_SOURCES.md` · `MODEL_TIERS.md` · `PROMPTS.md` · `CUSTOMER_CONVERSATIONS.md` · `GTM.md` · `UNIT_ECONOMICS.md` · `METRICS.md` · `LANDING_COPY.md` · `BUILD_LOG.md`
