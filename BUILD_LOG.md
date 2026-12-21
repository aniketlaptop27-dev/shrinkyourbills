# Build log

## Day 1 — 2026-12-18 (the day Credex sent the brief)
**Hours worked:** 0
**Shipped today:** Nothing
**Learned:** not applicable
**Stuck on:** i wasn't available due to family commitments
**Tomorrow:** Read the brief and break down the obejectives, deliverables and rules

## Day 2 — 2026-12-19
**Hours worked:** 3(1.5 planning and understanding + 1.5 setted up files in cursor IDE)
**Shipped today:** Nothing
**Learned:** read the "web dev assignment 2026 Credex". also understood how Credex team will analyze the code and github commit history
**Stuck on:** i stuck on breaking down the objectives and deliverables given by credex, noted everything with Notepad,started with comparing tokens and plans too for PRICING_SOURCES.md, understood what to document in BUILD_LOG.md, noted the techdeck required like javascript, typescript and markdown files like pricing sources, agents, readme and build log, setted up these files in CursorIDE because i started late so i compensated tomorrow's(day3) work by working late at night today
**Tomorrow:** start day 3 with brief broken into 6 MVPs and name the product Shrink Your Bills and push the project into my github repo

## Day 3 — 2026-12-20
**Hours worked:** 4
**Shipped today:** 6 MVP features, 14 required files.used the named the product ShrinkYourBills as planned. setted up Next.js + TypeScript + Tailwind and added CI (lint, type-check, tests) and built a sourced price catalog of 18 models from 6 providers then,, added the zod workload schema and 4 tests required and  deployed to Vercel (imported the github repo after pushing it); messaged people for customer conversations. Used ChatGPT to research prices then verified prices on the official pages myself. added, committed and pushed the project into my github repo
**Learned:** Anthropic(claude) charges extra to write to the prompt cache and Groq's batch and caching discounts don't stack and DeepSeek has peak and off-peak prices, so I used peak to avoid overstating savings
**Stuck on:** started late so i commited and pushed my CursorIDE project files around midnight, so 4 working days instead of 6 and so I prioritised,learnt that DeepSeek has no mid-tier model and Google fonts failed in the build, so I switched to system fonts
**Tomorrow:** Build the cost engine (downgrade, caching, batch, routing, 20% committed discount, no double-counting) with tests then start MODEL_TIERS.md then document the customer conversation

## Day 4 — 2026-12-21
**Hours worked:** 2.5
**Shipped today:** The cost engine named as src/lib/engine.ts, quality tiers per task in src/lib/tiers.ts, 9 engine tests including a double-count test and MODEL_TIERS.md with benchmark sources then i also ran tests in which 4 check the price list and 9 check the cost engine, therefore 13 tests pass and CI showed green.
**Learned:** The order the levers are applied in changes the result. If caching is priced on the old model and the model is also switched, the same saving gets counted twice. So each lever is measured on what is left after the previous one and the savings add up exactly to the total then i also found that Mistral Large 4 scores only 24 on the Artificial Analysis index, so despite its name it's in the budget tier
**Stuck on:** Tests failed at first with "'vitest' is not recognized" because node_modules wasn't installed in my folder. npm install fixed it. Also then i found out that 8 of the 18 models have no public benchmark score, so i had to place them by judgement and label them that way in MODEL_TIERS.md.
**Tomorrow:** A workload form that keeps its data across reloads, plain-English intake with Gemini (validated with zod, with a manual fallback), and the results page with a per-line breakdown and a savings chart. Write up the customer conversations.

## Day 5 — 2026-12-22
**Hours worked:** 
**Shipped today:** 
**Learned:** 
**Stuck on:** 
**Tomorrow:** 

## Day 6 — 2026-12-23
**Hours worked:** 
**Shipped today:** 
**Learned:** 
**Stuck on:** 
**Tomorrow:**