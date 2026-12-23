# Go-to-market

ShrinkYourBills is free. Its job is to find teams who overspend on LLM APIs, show them what they can fix on their own, and introduce the ones with large bills to Meterline's committed-capacity discount.

## Who it's for first

AI developers, indie hackers and early-stage startups who already pay for OpenAI, Anthropic, Gemini or other LLM APIs and want a smaller bill.

Why them first:

- **They pay the bill themselves**, so a saving matters personally, not just to a finance team.
- **They decide fast.** A solo developer or a 5-person startup can switch a model the same afternoon; a large company needs a procurement process.
- **They are easy to reach** in public developer communities.
- **The customer conversations point here.** The people I spoke to were spending anything from free credits to about $200 a month. One team only found caching and batch pricing when they went looking for savings, and said many developers and architects still don't know about them. That gap is exactly what the tool fills.

Larger teams come later. They have bigger bills, but need things this version doesn't have yet, such as cost per feature from real usage logs.

## Where to find them

- **Reddit:** r/LocalLLaMA and r/SaaS. Post a real breakdown ("we cut a $3,600/month chatbot bill to $120: here's the maths"), with the tool linked at the end, not a plain ad.
- **Hacker News:** a "Show HN" post. That audience will check the numbers, so every price links to the provider's official page and the method is in the repo.
- **GitHub:** the repo is public. The price table and model tiers are useful on their own; people who star or fork them are the right audience.
- **LinkedIn and X:** short posts with one real before-and-after figure, and the shareable report link, whose preview card shows the saving.
- **AI developer communities:** Discord and Slack groups for LLM builders, answering "why is my bill so high?" questions with a link to a report.

## What we say

- **Headline:** "Find out what your LLM bill should be."
- **Promise:** a free check in two minutes, no sign-up, every price sourced.
- **Proof, not hype:** "Show the maths" on every line, quality tiers with their sources, and an honest "your setup is already efficient" when it is. Every person I spoke to said they would not switch models on a price claim alone, so the tool never says a switch is safe; it tells users to test on a small slice of traffic first.

## How free turns into revenue

1. A developer checks their bill for free and gets savings they can make themselves.
2. They leave an email to keep the report or to hear when prices drop.
3. When the savings are over $1,000 a month, the results page explains Meterline's extra 20% committed-capacity discount.
4. Meterline follows up with those qualified leads.

Keeping the tool completely free maximises adoption and builds trust. A paywall would cut the number of people who find out they overspend, and those people are the leads.

## Launch plan

- **Week 1:** share with the people from the customer conversations and ask what's missing; fix the top issue.
- **Week 2:** post a real cost breakdown on r/SaaS and LinkedIn; post to r/LocalLLaMA with open-weight models featured.
- **Week 3:** Show HN, with the method and sources ready for scrutiny.
- **Ongoing:** re-check prices every month and post when a price drop changes a recommendation; that is also when price-alert emails go out.

## Risks

- **Prices change often.** A stale price destroys trust, so the check date is shown on the page and prices are re-checked monthly.
- **Quality isn't one number.** The tiers come from public benchmarks; the tool says so and recommends testing on real prompts.
- **Small bills mean small savings.** For many indie developers the honest answer is "save $20 a month". That still builds trust, and some of those developers will work at bigger companies later.
