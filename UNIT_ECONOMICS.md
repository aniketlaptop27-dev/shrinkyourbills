# Unit economics

ShrinkYourBills is free to use, so the economics are simple: running costs are small and mostly fixed, and the value comes from leads that turn into Meterline customers. All prices below were checked on 23 Dec 2026.

## What one user costs

The cost engine runs in the visitor's browser, so a calculation costs almost nothing. The only per-use costs are:

- **AI intake (optional):** about 2,500 input and 600 output tokens per call on Gemini 3.1 Flash-Lite ($0.25 / $1.50 per 1M tokens) ≈ **$0.0015 per call**. Today it runs on Gemini's free tier, so the real cost is $0.
- **Email:** Resend's free plan covers 3,000 emails a month (100 a day); the Pro plan is $20/month for 50,000 emails, about **$0.0004 per email**.
- **Database rows:** a report and a lead are a few hundred bytes each. Supabase's free plan includes a 500 MB database, enough for over a million reports.

So 1,000 visitors who all use the AI box and half leave an email cost about **$1.50 of AI and under $0.25 of email**, or nothing at all within the free tiers.

## Fixed costs

- **Today (assignment):** $0. Vercel Hobby, Supabase Free, Resend Free and Gemini's free tier.
- **As a real product:** about **$46/month**:
    - Vercel Pro, $20/month: the free Hobby plan is for non-commercial use only, and a lead-generation tool for Meterline is commercial.
    - Supabase Pro, $25/month: free projects pause after a week of inactivity, which a public tool can't afford.
    - A domain, about $1/month: also needed so Resend can email every user, not just the account owner.
    - Resend stays on Free until more than 100 emails a day.

## What a lead is worth

Assumption (to be checked with Meterline): Meterline earns about **5% of the annual LLM spend** it manages for a customer.

A qualified lead is a team that could save over $1,000 a month, which in practice means a bill of roughly $3,000+ a month, or $36,000+ a year. At 5%, one such customer is worth about **$1,800 a year** to Meterline.

## Funnel (assumptions to measure, not results)

Per 1,000 visitors:

1. 600 run a calculation (60%)
2. 60 leave an email (10% of those)
3. 6 have savings above $1,000/month (10% of emails)
4. 1 becomes a Meterline customer (about 15% of qualified leads)

Value: about $1,800 a year per 1,000 visitors. Variable cost for those 1,000 visitors: under $2.

## Break-even

Fixed costs are about $46 × 12 = $552 a year. One Meterline customer ($1,800/year) covers that more than three times over, so the tool breaks even with **one new Meterline customer every three to four months**. Equivalently, it needs a few thousand visitors per customer at the funnel above.

## Customer acquisition cost

The launch channels (Reddit, Hacker News, GitHub, LinkedIn, X, developer communities) cost time, not money, so the cash CAC is close to zero. The real cost is founder time: writing honest cost breakdowns and answering questions.

## What would change these numbers

- **Bigger customers:** one team spending $20,000 a month is worth more than 100 indie developers. Targeting teams with real bills matters more than raw traffic.
- **Lead quality:** if few visitors have bills above $3,000 a month, the 10% "qualified" rate falls and break-even needs more traffic.
- **AI abuse:** capped by a per-IP limit and a hard $1/day AI budget, so the worst case is $30 a month.
- **Price alerts:** a monthly email to past users when prices drop brings them back at almost no cost and may be the cheapest way to turn a lead into a customer.
