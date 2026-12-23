# Metrics

## North-star metric

**Qualified leads per week:** people who leave an email on a report showing over $1,000 a month in savings.

This is the number that turns into Meterline revenue. Traffic or reports alone can grow without anyone useful arriving; qualified leads can't.

Measured from the `leads` table in Supabase: `kind = 'report'` and `monthly_savings > 1000`, grouped by week.

## Funnel

1. **Visitors:** people who open the home page. Measured with Vercel Web Analytics (free on Hobby; to switch on).
2. **Reports run:** visitors who get a valid result. Target: 60% of visitors.
3. **AI intake use:** reports started from the plain-English box. Shows whether the AI feature earns its cost.
4. **Emails captured:** rows in `leads`. Target: 10% of reports.
5. **Shares:** rows in `reports` created from the share button. Each share is free distribution.
6. **Qualified leads:** the north star.
7. **Meterline customers:** tracked by Meterline, reported back.

## Quality and trust

- **"Already efficient" rate:** share of reports with under $50 of savings. If it's very high, we're attracting the wrong audience; if it's near zero, check that the engine isn't overstating savings.
- **Intake success rate:** AI replies that pass validation ÷ all intake calls. A drop means the prompt broke (see PROMPTS.md).
- **"AI guess" edits:** how often users change fields the AI filled. Lots of edits on one field means the prompt guesses it badly.
- **Price freshness:** days since `PRICING_CHECKED_ON`. Must stay under 31.

## Guardrails

- **AI spend per day:** from the `ai_spend` table. Hard cap $1/day in code (the brief allows $5).
- **Rate-limit hits:** 429 responses per day. A spike means abuse or a limit set too low.
- **Email delivery:** `email_sent` true ÷ all leads. Today this is low by design: without a verified domain, Resend only delivers to the owner's address.
- **Lighthouse (mobile):** Performance ≥ 85, Accessibility ≥ 90, Best Practices ≥ 90, checked before each release.
- **CI:** lint, type-check and tests green on every push.

## What isn't measured yet

- Page visits and drop-off between steps, until Vercel Web Analytics is enabled.
- Whether people actually switch models after reading a report. The only way to learn this is to ask them, for example in a follow-up email a month later.
