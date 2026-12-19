# Pricing sources

Every price used by the cost engine (`src/lib/pricing.ts`), with the official page it came from and the date it was checked.
All prices are USD per 1M tokens, standard tier, short-context rates unless noted.

## OpenAI
Source: https://developers.openai.com/api/docs/pricing
- GPT-6.3 Astra: input $8.00 / cached input $0.40 / output $40.00 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-20
- GPT-6.2 Sol: input $2.00 / cached input $0.10 / output $10.00 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-20
- GPT-6.1 Terra: input $1.00 / cached input $0.05 / output $5.00 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-20
- GPT-6 Luna: input $0.10 / cached input $0.01 / output $0.50 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-20
- Prompt caching: no separate write fee; cached input billed at the "cached input" price above — https://developers.openai.com/api/docs/pricing — checked 2026-12-20
- Batch: Batch tier is 50% of Standard for input, cached input and output — https://developers.openai.com/api/docs/pricing — checked 2026-12-20

## Anthropic
Source: https://claude.com/pricing
- Claude Fable 5.2: input $8 / output $40 per 1M tokens — https://claude.com/pricing — checked 2026-12-20
- Claude Opus 5.5: input $4 / output $20 per 1M tokens — https://claude.com/pricing — checked 2026-12-20
- Claude Sonnet 5.5: input $2 / output $10 per 1M tokens — https://claude.com/pricing — checked 2026-12-20
- Claude Haiku 5.5 (prompts ≤ 100K tokens): input $0.10 / output $0.50 per 1M tokens — https://claude.com/pricing — checked 2026-12-20
- Prompt caching (5-minute TTL): Fable 5.2 write $10 / read $0.20; Opus 5.5 write $5 / read $0.20; Sonnet 5.5 write $2.50 / read $0.10; Haiku 5.5 write $0.125 / read $0.01 — https://claude.com/pricing — checked 2026-12-20
- Batch: 50% off — https://claude.com/pricing — checked 2026-12-20

## Google (Gemini)
Source: https://ai.google.dev/gemini-api/docs/pricing (paid tier)
- Gemini 3.1 Pro (preview), prompts ≤ 200K: input $2.00 / output $12.00 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-20
- Gemini 3.5 Flash: input $1.50 / output $9.00 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-20
- Gemini 3.1 Flash-Lite (text): input $0.25 / output $1.50 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-20
- Context caching (cached input): 3.1 Pro $0.20; 3.5 Flash $0.15; 3.1 Flash-Lite $0.025 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-20
- Context cache storage: $4.50 (3.1 Pro) and $1.00 (Flash models) per 1M tokens per hour. **Not modelled** in v1 (see note below) — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-20
- Batch: 50% off input and output — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-20

## Mistral
Source: https://docs.mistral.ai/inference/pricing
- Mistral Large 4: input $0.70 / cached input $0.07 / output $2.10 per 1M tokens — https://docs.mistral.ai/inference/pricing — checked 2026-12-20
- Mistral Small 4: input $0.15 / output $0.60 per 1M tokens (no cached price published) — https://docs.mistral.ai/inference/pricing — checked 2026-12-20
- Ministral 3 (3B): input $0.10 / output $0.10 per 1M tokens (no cached price published) — https://docs.mistral.ai/inference/pricing — checked 2026-12-20
- Batch: 50% off — https://docs.mistral.ai/capabilities/batch/ — checked 2026-12-20

## DeepSeek
Source: https://api-docs.deepseek.com/quick_start/pricing
- DeepSeek V4 Pro (peak): cache-miss input $1.32 / cache-hit input $0.044 / output $3.96 per 1M tokens — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-20
- DeepSeek V4.1 Flash (peak): cache-miss input $0.30 / cache-hit input $0.006 / output $1.20 per 1M tokens — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-20
- Off-peak rates are half of peak; the engine uses peak (conservative). No batch discount published — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-20

## Groq (open-weight models on a hosted provider)
- gpt-oss-120b: input $0.33 / output $0.71 per 1M tokens — https://console.groq.com/docs/models — checked 2026-12-20
- gpt-oss-20b: input $0.17 / output $0.36 per 1M tokens — https://console.groq.com/docs/models — checked 2026-12-20
- Prompt caching: 50% off cached input tokens on gpt-oss models, no write fee — https://console.groq.com/docs/prompt-caching — checked 2026-12-20
- Batch: 50% off; does **not** stack with the caching discount — https://console.groq.com/docs/batch — checked 2026-12-20

## Notes and assumptions
- **Short-context rates only.** Gemini (>200K) and Anthropic Haiku (>100K) charge more for very long prompts. The form caps typical inputs well below these thresholds; a request above them is flagged rather than mispriced.
- **Gemini cache storage** is billed per token per hour, which depends on how long a cache lives, not on request volume. v1 ignores it and says so in the results. For high-volume workloads it is small next to the per-request saving.
- **DeepSeek peak vs off-peak:** using peak prices means we never overstate DeepSeek's savings.
- **Mistral Small 4 and Ministral** have no published cached-input price, so the engine offers no caching lever for them.
