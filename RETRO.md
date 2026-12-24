# Retro

### 1. The hardest bug you hit, and how you found it: what you suspected, what you tried, what worked.

On 23 December I deployed lead capture and report sharing, and three things broke on the live site. Creating a share link and submitting an email signup both returned 502, and the plain-English intake started returning 503. Input validation still worked: an invalid email got the expected 400.

I first suspected my Supabase configuration: the URL, the service-role key or the database setup. The project was responding, so I redeployed and tested again. Nothing changed.

Next I added error logging to `src/lib/db.ts` so I could see the actual database response instead of a generic error.

Then I opened the Supabase Table Editor and found there were no tables at all. I had written the SQL schema file but never run it in the Supabase SQL Editor. After I ran it, the intake worked again, but signups and share links still failed.

So the database functions worked, but inserts into the `leads` and `reports` tables didn't. The service-role permissions on those two tables had never been granted. A database setup can pass a local test and still have the wrong permissions in production. The key clue was that one kind of call worked while another failed with the same credentials, so the credentials were fine and the problem was permissions. I also added error logging, so next time the real database error shows in the logs instead of a generic message. Both features returned 200, and the report email arrived in my Gmail.

A database that works in local tests can still have the wrong permissions in production. And without the logging I added, I would have kept guessing for a lot longer.

### 2. A decision you reversed during the week, and what changed your mind.

I changed how the app shows its "already efficient" verdict.

At first I followed the assignment literally: if estimated monthly savings were under $50, the app said the user's setup was already efficient.

While testing the live site on 22 December, I got a result for a workload with a bill of about $50. It showed savings of roughly 87%, or $43 a month, and the app still called the setup already efficient. The condition was doing exactly what I wrote, since $43 is under $50. But no user would call cutting 87% of a bill "already efficient". I had looked only at the dollar amount and ignored the share of the bill being saved.

Now, when savings are under $50 but at least 15% of the bill, the app says the bill is small but still has real savings. For example: you could save $43 a month, which is 87% of your current bill. The "already efficient" message only appears when it's true.

It cost one more condition in the results logic. People make money decisions from these results, so I decided the wording deserved as much care as the maths.

### 3. How your intake prompt evolved: show one input that broke an early version and how you fixed it.

The plain-English intake needed the most testing, because people describe their LLM usage in every possible format.

I wrote prompt version 1 on 22 December. It told Gemini to return a single JSON object, limited the allowed model IDs, task types and quality levels, and gave rules for converting different units into monthly token estimates. I tested it with six inputs on the live site.

This one broke it:

"We use GPT-4o for our customer support bot, around 100k messages per month."

Version 1 mapped GPT-4o to GPT-6 Luna, the smallest OpenAI model in my catalogue. That meant the app calculated the user's current bill with a much cheaper model than the one they actually use, so the savings figures were wrong.

In version 2, every model in the prompt lists its provider and size class, and an unknown model maps to one of similar size instead of the cheapest option. I fixed two smaller problems at the same time. Version 1 had classified "writing product descriptions" as code generation, so version 2 picks code generation only when the output is code. It also hadn't recognised overnight work as batchable, so version 2 adds rules for overnight, scheduled and nightly workloads.

I re-ran the tests the same day. GPT-4o mapped to GPT-6.2 Sol, product descriptions were classified as chat, and overnight summaries were marked fully batchable.

One test tried to make the system set the request count to -1. Version 1 obeyed, and the Zod check rejected the reply, so the user got an error instead of a filled form. Version 2 no longer returns -1, but it set the value to 1 and flagged it as an AI guess, so the injected instruction still influenced the result. That's why I kept Zod validation as a separate layer instead of relying on the prompt alone.

### 4. How you used AI coding tools: which ones, for what, what you didn't trust them with, and one time they were wrong and you caught it.

My main tool was Claude in agent mode. I used it to plan the build, research pricing and model benchmarks, and draft the README, architecture notes and business documents. Cursor was my editor, where I reviewed files, ran commands, made changes and kept the build log. I used ChatGPT to organise and tidy the final documentation.

I didn't accept generated code just because it ran. Before committing anything, I ran the tests, linting and TypeScript checks myself, and after each deploy I had the important features tested on the live site and reviewed the results.

That mattered with the Supabase problem on 23 December. The database setup had passed local tests and the SQL looked correct, but production was still rejecting inserts because the table permissions were missing. I only found it by testing the deployed site, checking the Table Editor and reading the database responses. Then I added the grants and re-tested signup, email and sharing.

I was happy to use AI tools to go faster on code, documentation, debugging and security checks, as long as I checked what they produced. The commits, deployments, accounts and keys, and final decisions were mine. When something worked locally but failed live, finding and fixing it was my job.

### 5. Self-rating from 1 to 10 on discipline, code quality, design sense, problem-solving and product thinking, with one sentence of reasoning each.

- Discipline, 8/10: I kept a daily build log, committed on all five development days using Conventional Commits, kept CI running and stayed on the submission timeline, though I did no development work on the first two days.

- Code quality, 8/10: I used strict TypeScript, Zod validation, a deterministic cost engine and 32 automated tests, but two database issues still reached production.

- Design sense, 8/10: I made the results readable on mobile, rebuilt the savings chart when its labels became unreadable, and scored 92 Performance, 100 Accessibility and 100 Best Practices in Lighthouse mobile.

- Problem-solving, 9/10: I worked through the production database failures one step at a time until I found the missing permissions, and fixed the intake prompt through repeated live tests.

- Product thinking, 8/10: I made three product changes based on real customer conversations, and reworked how savings and Meterline recommendations were presented when I saw that correct numbers could still confuse users.

I'm happy with how much I built in five development days, and there are things I'd do differently next time. Most of all, I learned to check that the product works correctly for the person using it, and not to stop once the code runs.
