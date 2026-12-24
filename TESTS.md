# Tests

39 tests in 6 files, run with Vitest. CI runs them on every push to `main`, together with lint and the TypeScript check.

```bash
npm test            # all tests once
npx vitest          # watch mode
npm run lint && npm run typecheck && npm test   # everything CI runs
```

The brief asks for at least 8 tests, with 5 or more on the cost engine (including a double-count test) and 2 or more on validating the AI's output. This suite has 11 engine tests, including the double-count test (test 4), and 7 intake-validation tests.

## Cost engine (src/lib/engine.test.ts): 11 tests

1. **Computes current monthly cost from list prices.** 100,000 requests × (2,000 × $8 + 500 × $40) ÷ 1M = exactly $3,600/month on GPT-6.3 Astra.
2. **Downgrades to the cheapest model that meets the quality bar, and never to a pricier one.** No other eligible model is cheaper than the recommendation; a user already on it gets a $0 downgrade saving.
3. **Keeps "must stay frontier" workloads on tier-1 models.**
4. **Does not double-count levers.** The five savings (model, routing, caching, batch, committed) add up exactly to the total, none is negative, and caching is priced on the new model. Pricing it on the old model would overstate the saving; the test checks that it isn't done that way.
5. **Only caches prefixes above the minimum size and only where a cache price exists.** A 900-token prefix gets nothing; Mistral Small 4 (no published cache price) gets nothing; a long prefix on GPT-6.2 Sol does.
6. **Does not stack Groq batch and caching discounts.** On Groq, both levers together equal the better single discount; on OpenAI, both together beat either alone.
7. **Routes a share of easy requests only when the model is kept.** A Sonnet user who must stay frontier keeps Sonnet with 30% of chat routed; a downgraded line has no routing.
8. **Never recommends tiny models for agentic work.**
9. **Is honest about small savings and highlights Meterline for large ones.** A tiny workload gets the "efficient" verdict; a huge one gets "meterline"; annual savings are exactly 12 × monthly.
10. **Never claims a model below the quality bar is good enough.** Added after a live bug: the reason said Haiku was "already the cheapest model that meets your bar" above a warning that it wasn't.
11. **Gives both the list price and the optimised price when caching or batch help.** Added after a screenshot showed a line headed $2,520 → $39 while its sentence quoted $86 (the list price). Since Day 7 it also checks that the sentence names only the discount that applies: the recommended DeepSeek model has no batch discount, so the line says "with caching", not "with caching and batch".

## Intake validation (src/lib/intake.test.ts): 7 tests

The AI's reply is never trusted; these tests check that only valid replies reach the form.

1. **Accepts a valid reply and keeps the list of inferred fields.**
2. **Accepts JSON wrapped in a markdown code fence.**
3. **Rejects replies that are not pure JSON**, such as "Sure! Here is your JSON: …".
4. **Rejects unknown models, negative numbers, decimals, out-of-range shares, unknown task types and unknown inferred fields.**
5. **Rejects more than 10 lines and passes on the model's reason for an empty reply** (for example "This is a cake recipe.").
6. **Caps input length and fences user text as data.** Over 2,000 characters or under 10 is refused; user text sits inside `<usage>` tags.
7. **Lists every model with its provider and size,** so unknown models map to the right size. Added after prompt v1 mapped GPT-4o to OpenAI's smallest model.

## Price catalog (src/lib/pricing.test.ts): 4 tests

1. **Covers all six required providers, each with a flagship and a small model.**
2. **Includes at least one open-weight model on a hosted provider.**
3. **Has sane prices:** positive, cache read cheaper than input, batch discount between 0 and 1, every source URL on https.
4. **Has unique ids and throws on unknown ones,** so a typo can never produce a $0 bill.

## Sharing, leads, customer-driven features and limits (src/lib/day6.test.ts): 9 tests

1. **Strips use-case names before a report is shared** ("Acme Corp support bot" becomes "Use case 1").
2. **Accepts a valid lead, normalises the email and rejects bad ones.**
3. **Builds an email with the real numbers and the share link.**
4. **Orders lines by cost and gives shares that add up to 100%** (from customer conversation 3).
5. **Shows cost per active user only when users are given** (from customer conversation 2).
6. **Keeps each line's inputs so the maths can be shown** (from customer conversation 1).
7. **Hashes IPs consistently without exposing them.**
8. **Prices an intake call at about a tenth of a cent.**
9. **Blocks the sixth lead from one IP within an hour** (in-memory fallback).

## In-memory guard (src/lib/guard.test.ts): 2 tests

The fallback limits used when Supabase isn't configured (local development).

1. **Limits each IP per hour and frees it after an hour.**
2. **Stops all calls at the daily cap and resets the next UTC day.**

## Tested outside the unit tests

- **Database (supabase/schema.sql):** run on a real Postgres (PGlite) before release: the rate-limit function blocks the 6th request and resets after the window, the AI budget turns off once spending passes the cap, bad `kind` values are rejected, and Row Level Security is on for all four tables.
- **End to end against a stand-in Supabase API:** share link, signup, the public report page (names removed), Open Graph and Twitter images (1200×630 PNG), and "not found" for missing or malformed ids.
- **Live site:** the intake tested with six difficult inputs on prompt v1 and again on v2 (results in PROMPTS.md); signup, email delivery and share links tested after deploying.
- **Lighthouse (mobile), live:** Performance 92, Accessibility 100, Best Practices 100.

## Not covered yet

- Browser-level tests of the React components (form, results), which were checked by hand and with Playwright screenshots instead.
- The API routes are tested end to end against the stand-in database, not in CI.

## Day 7 fixes (src/lib/day7.test.ts): 6 tests

Added after an end-to-end test of the live site found these problems.

1. **Names only the discounts that lowered the price.** `discountLabel` returns "caching and batch", "caching", "batch" or nothing.
2. **No "batch" on a line with nothing batchable.** The 90,000-chat support bot (0% can wait) now says "with caching."
3. **No "caching" on a line with no repeated prefix.** An overnight summarisation line never mentions caching.
4. **One https pricing link per provider.** The source links in "Show the maths" and the assumptions match each model's `sourceUrl`.
5. **Intake prompt v3 counts the user's message in inputTokens.** The prompt says input is everything sent per request, and the cached prefix share is never 100% for chat.
6. **A wordy "AI guess" entry doesn't throw away a good reply.** The first live run of prompt v3 put "inputTokens (system prompt + typical message)" in `inferred`, and the strict check rejected the whole reply. The parser now keeps the field name the phrase starts with; an entry that names no field (such as "price") still fails.
