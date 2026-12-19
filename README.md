# ShrinkYourBills

A free tool for engineers and founders who pay for LLM APIs: describe your workload and see what you spend today, which cheaper models meet your quality bar, and how much prompt caching, batch pricing and routing would save. Every price links to the provider's official pricing page.

> Work in progress for the Credex / Meterline Round 1 assignment. Screenshots, demo video, deployed URL and the Decisions section are added as features land.

## Quick start

```bash
npm install
cp .env.example .env.local   # fill in keys when the AI intake and lead capture land
npm run dev                  # http://localhost:3000
```

Checks (the same ones CI runs on every push to `main`):

```bash
npm run lint
npm run typecheck
npm test
```

## Deploy

Import the GitHub repo into Vercel, keep the default Next.js settings, and add the variables from `.env.example` under Project Settings → Environment Variables.

## Project layout

- `src/lib/pricing.ts`: every model price, each with its source URL (also listed in `PRICING_SOURCES.md`)
- `src/lib/workload.ts`: the workload schema (zod), shared by the form, the AI intake and the cost engine
- `.github/workflows/ci.yml`: lint, type-check and tests on every push to `main`
