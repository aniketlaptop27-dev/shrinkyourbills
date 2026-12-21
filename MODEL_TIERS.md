# Model tiers

ShrinkYourBills only suggests a cheaper model if it meets the quality bar the user picked:

- **Must stay frontier:** tier 1 only.
- **Good enough is fine:** tier 1 or 2.
- **Cheapest that works:** tier 1, 2 or 3.

The tiers are set in code in `src/lib/tiers.ts`. This file explains where each one comes from.

## Sources

- **Artificial Analysis Intelligence Index** (combines reasoning, knowledge, maths and coding evals): https://artificialanalysis.ai/leaderboards/models, read 2026-12-20 (page copy dated 2026-12-19). Scores are for each model's highest reasoning setting as listed.
- **arena.ai leaderboard** (rankings from human votes): https://arena.ai/leaderboard, read 2026-12-20. Used only as a cross-check, because it lists very few of these models.
- **Provider positioning** (flagship, mid or small) from each provider's own model page, linked in `PRICING_SOURCES.md`. Used only when no benchmark score was published.

## Base tier rule

- AA Intelligence Index of 50 or more: **tier 1 (Frontier)**.
- 35 to 49: **tier 2 (Strong)**.
- Below 35: **tier 3 (Budget)**.

## Task adjustments

- **Classification and summarisation:** a tier-3 model counts as tier 2. These tasks are narrow and easy to check, and small models do them well.
- **Code generation and agentic work:** the two smallest models (Ministral 3 3B and gpt-oss-20b) are never recommended, because these tasks need multi-step reasoning.
- An adjustment never moves a model up to tier 1. Users who choose "must stay frontier" only see frontier models.

## Every model's tier

### Tier 1: Frontier

- **Claude Fable 5.2:** AA index 62, set by benchmark. Also #1 on arena.ai's Agent index.
- **GPT-6.3 Astra:** AA index 61, set by benchmark. #1 in arena.ai Text.
- **Claude Opus 5.5:** AA index 55, set by benchmark.
- **GPT-6.2 Sol:** AA index 54, set by benchmark.
- **Claude Sonnet 5.5:** AA index 52, set by benchmark.
- **Gemini 3.1 Pro (preview):** score not shown, set by **judgement**. It is Google's flagship, and its price ($2/$12) is in line with the other tier-1 models.

### Tier 2: Strong

- **GPT-6.1 Terra:** AA index 47, set by benchmark.
- **DeepSeek V4.1 Flash:** AA index 38, set by benchmark. #17 in arena.ai WebDev.
- **DeepSeek V4 Pro:** listed without a score, set by **judgement**. It is DeepSeek's larger model, so it is placed no lower than Flash, and conservatively, because no score is published.
- **Gemini 3.5 Flash:** score not shown, set by **judgement**. It is Google's mid-size model.

### Tier 3: Budget

- **Claude Haiku 5.5:** AA index 34, set by benchmark (just below the 35 cut-off).
- **GPT-6 Luna:** AA index 24, set by benchmark.
- **Mistral Large 4:** AA index 24, set by benchmark. That is lower than its "Large" name suggests.
- **gpt-oss-120b (on Groq):** score not shown, set by **judgement**. It is an open-weight model; the top open-weight score on AA is 43, and this model does not hold it.
- **Gemini 3.1 Flash-Lite:** score not shown, set by **judgement**. It is Google's smallest model.
- **Mistral Small 4:** listed without a score, set by **judgement**. It is a small model.
- **gpt-oss-20b (on Groq):** listed without a score, set by **judgement**. It is a small open-weight model, marked tiny, so it is never used for codegen or agentic work.
- **Ministral 3 (3B):** listed without a score, set by **judgement**. It has 3B parameters, so it is marked tiny and is never used for codegen or agentic work.

"Score not shown" means the score wasn't in the part of the page I read. "Listed without a score" means the page lists the model but gives it no score.

## Known limitations

- An overall benchmark score says nothing about a specific prompt. Every recommendation shows its trade-off and advises testing on your own prompts before moving all traffic.
- Eight models are tiered by judgement rather than benchmark, and are marked above. When a score is published, the tier should be updated.
- Benchmarks change every few weeks. Like prices, tiers carry a "checked on" date and should be re-checked before each release.
- **Routing assumption:** when a user keeps their model, the engine assumes some requests are easy enough to send to the cheapest tier 1–2 model: chat 30%, classification 50%, summarisation 30%, codegen 15%, RAG 30%, agentic 0%. These are deliberately conservative guesses, not measurements, and they are shown to the user on the results page.
