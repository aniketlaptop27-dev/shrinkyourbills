# Architecture

ShrinkYourBills is one Next.js 16 app on Vercel. The cost maths runs in the browser; a few small server routes handle everything that needs a secret: the AI intake, email signups and share links. Supabase stores data; Resend sends email; Gemini reads plain-English descriptions.

```mermaid
flowchart LR
  subgraph Browser
    Form[Workload form<br/>saved in localStorage]
    Engine[Cost engine<br/>engine.ts · no AI]
    Results[Results page]
  end
  subgraph Vercel["Vercel (server routes)"]
    Intake["/api/intake"]
    Lead["/api/lead"]
    Report["/api/report"]
    Share["/r/[id] page<br/>+ OG / Twitter image"]
  end
  Gemini[(Gemini 3.1<br/>Flash-Lite)]
  DB[(Supabase Postgres<br/>RLS on, server-only)]
  Resend[(Resend email)]

  Form -- plain English --> Intake --> Gemini
  Intake -- checks limits and AI budget --> DB
  Intake -- validated lines --> Form
  Form --> Engine --> Results
  Results -- email + workload --> Lead --> DB
  Lead --> Resend
  Results -- workload --> Report --> DB
  Share -- loads report --> DB
```

## The parts

**Shared logic (`src/lib`), used by both browser and server:**

- `pricing.ts`: 18 models from 6 providers, prices per 1M tokens, cache and batch rules, and a source URL for each. Kept in code so every change is reviewed in git and tested.
- `workload.ts`: the zod schema for a workload (1 to 10 lines, plus optional active users). The form, the AI intake, the API routes and stored reports all validate against it.
- `tiers.ts`: quality tier per model and task, from public benchmarks (`MODEL_TIERS.md`).
- `engine.ts`: the deterministic cost engine. Same input, same output; no network, no AI.

**Browser (`src/components`):**

- `Calculator.tsx` holds the form state and saves it to localStorage, so a reload keeps it. It runs the engine on every change and shows the results instantly.
- `IntakeBox.tsx` sends a description to `/api/intake` and validates the reply again before filling the form.
- `Results.tsx` and `LeverChart.tsx` render the report; the same component renders shared reports on the server.
- `LeadForm.tsx` and `ShareButton.tsx` call `/api/lead` and `/api/report`.

**Server routes (`src/app/api`, `src/app/r/[id]`):**

- `/api/intake`: size check → zod check → per-IP rate limit and daily AI budget (in Supabase) → Gemini → zod check of the reply → spend recorded. Fails closed: if the budget can't be checked, no AI call is made.
- `/api/lead`: zod check (email, workload) → rate limit → save an anonymised report → send the email → save the lead with a hashed IP.
- `/api/report`: zod check → rate limit → save an anonymised report → return its public URL.
- `/r/[id]`: public report page. It recalculates with today's prices from the stored workload. Metadata and preview images are generated per report.

## How the cost engine works

For each workload line, five levers are applied in a fixed order. Each saving is measured on the cost left after the previous lever:

1. **Cheaper model:** the cheapest model whose tier meets the user's quality bar for that task.
2. **Routing:** only if the model is kept; a stated share of easy requests goes to the cheapest strong model.
3. **Prompt caching:** on the model(s) now serving the traffic, only for prefixes of 1,024+ tokens and only where a cache price is published.
4. **Batch pricing:** on the share of requests that can wait; Groq's batch and cache discounts don't stack.
5. **Meterline committed discount:** a flat 20%, shown separately.

Because every saving is the difference between two consecutive totals, the savings add up exactly to the total, and nothing is counted twice. A unit test checks this.

## Data

Four tables in Supabase (`supabase/schema.sql`):

- `reports`: an anonymised workload (use-case names replaced) plus its totals. This is what share links point to.
- `leads`: email, kind (`report` or `price_alert`), linked report, totals, a salted hash of the IP and whether the email was sent.
- `rate_counters`: fixed-window counters per route and hashed IP.
- `ai_spend`: calls and cost per UTC day.

Row Level Security is on for every table with no policies, and the public roles have no grants, so the publishable key can't read or write anything. Only the server, with the secret key, can. Rate limits and the AI budget run as Postgres functions, so they are atomic across all server instances.

## Security and privacy

- Every secret (Gemini, Supabase, Resend) is used only in server code and lives in Vercel's environment variables. Nothing secret is in the repo or the browser bundle.
- All input is size-capped before parsing and validated with zod, and the AI's output is validated again.
- User text sent to Gemini is wrapped in `<usage>` tags and treated as data; numeric limits are enforced in code, not just in the prompt.
- Shared reports contain no email, IP, use-case names or plain-English text.
- IPs are stored only as a salted SHA-256 hash.

## Limits and costs

- AI intake: 10 calls per IP per hour, a hard $1/day budget (the brief allows $5), 2,000 characters maximum.
- Signups: 5 per IP per hour. Share links: 30 per IP per hour.
- One intake call costs about $0.0015 at paid prices; it currently runs on Gemini's free tier.

## Known limitations

- Email only reaches the Resend account owner until a domain is verified; other signups are saved and get their link on screen.
- A missing share link shows "not found" but returns HTTP 200, because the page streams before the report is loaded (Next.js Cache Components).
- Quality tiers come from aggregate benchmarks; 8 of 18 models are tiered by judgement.
