# ShrinkYourBills

ShrinkYourBills is a free tool from **Meterline** (the fictional company in the brief). It is for engineers and founders who pay for LLM APIs: describe your workload and see what you spend today, which cheaper models meet your quality bar, and how much prompt caching, batch pricing and routing would save. Every price links to the provider's official pricing page. Teams with large bills are pointed to Meterline's committed-capacity discount, which is how the free tool brings Meterline its leads.

**Live:** https://shrinkyourbills.vercel.app/

**Demo video:** https://youtu.be/icWKPQq5CQM

> Built for the Credex / Meterline Web Development Intern Round 1 assignment, 18–24 Dec 2026.

## What it does

- **Two ways in:** a form, or a plain-English description that an AI turns into the form for you to review.
- **Deterministic cost engine:** current cost, cheaper model, routing, caching, batch and Meterline's committed discount, applied in a fixed order with no double-counting.
- **Results you can check:** "Show the maths" on every line, each feature's share of the bill, cost per active user, and the top 3 alternatives with trade-offs.
- **Keep or share it:** email the report (or a price-drop alert), or get a public link with names removed and a preview image for LinkedIn, X and WhatsApp.
- **Abuse protection:** per-IP rate limits, input size caps and a hard $1/day AI budget, all held in the database.

## Screenshots

**Home: describe your usage in plain English or fill in the form**

![Home page](docs/screenshots/home.png)

**Results: savings, cost per user and where the savings come from**

![Results](docs/screenshots/results.png)

**Line by line, most expensive first, with "Show the maths" open**

![Show the maths](docs/screenshots/show-the-maths.png)

**Keep the report: email it or get a shareable link**

![Keep this report](docs/screenshots/keep-report.png)

**Shared report page (use-case names removed)**

![Shared report](docs/screenshots/share.png)

**Transactional email via Resend.** It's sent from Resend's test sender, which only delivers to the account owner until a domain is verified.

![Report email](docs/screenshots/email.png)

**Lighthouse (mobile) on the live site**

![Lighthouse scores: Performance 92, Accessibility 100, Best Practices 100](docs/screenshots/lighthouse.png)

## Decisions

Five trade-offs that shaped the build.

1. **The cost engine runs in the browser, with no AI.** Every number is plain TypeScript that runs on the user's device: instant results, no server cost per calculation, and the same input always gives the same output. AI is used in one place only, to turn a plain-English description into the form, and its reply is checked with zod and shown for review before anything is calculated. *Rejected:* asking an LLM to estimate savings. It's cheaper to build, but the answers can't be tested or trusted with money decisions.
2. **Savings are applied in a fixed order and measured on what's left.** Cheaper model → routing → caching → batch → Meterline's 20%. Each lever's saving is the difference between two consecutive totals, so they add up exactly and nothing is counted twice; a unit test checks this. *Rejected:* computing each lever's saving independently and adding them up. It's simpler, but it overstates savings, for example by caching on a model the user is moving away from.
3. **Prices and quality tiers live in code, with a source for each.** 18 models from 6 providers, each linked to its official pricing page, with tiers from public benchmarks (`PRICING_SOURCES.md`, `MODEL_TIERS.md`). Every price change is reviewed in git and checked by tests. *Rejected:* a database table or a live pricing API. It's easier to update, but there's no review trail, and one bad row would silently change every result. Trade-off: prices must be re-checked by hand, so the check date is shown on the page.
4. **Conservative numbers over impressive ones.** DeepSeek is priced at peak rates, Gemini's cache storage fee is ignored rather than guessed, routing assumes modest shares of easy requests, and small bills are told honestly that there's little to save. Recommendations say to test a cheaper model on 5–10% of traffic first. *Rejected:* best-case numbers. They'd look better in a demo, but every person in the customer conversations said they wouldn't switch on a price claim alone.
5. **Abuse protection lives in the database, and the AI fails closed.** Per-IP rate limits and a hard $1/day AI budget are Postgres functions in Supabase, so they hold across every server instance. If the budget can't be checked, the intake makes no AI call and users get the manual form. *Rejected:* in-memory limits (the first version), which reset on every restart and are separate per instance. Trade-off: when the database is down, the AI helper is down too, though the calculator still works.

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

`ARCHITECTURE.md` · `TESTS.md` · `PRICING_SOURCES.md` · `MODEL_TIERS.md` · `PROMPTS.md` · `CUSTOMER_CONVERSATIONS.md` · `GTM.md` · `UNIT_ECONOMICS.md` · `METRICS.md` · `LANDING_COPY.md` · `BUILD_LOG.md` · `RETRO.md`
