# Customer conversations

Three conversations with people who use LLM APIs at work, held over chat (WhatsApp and Telegram) in December 2026. I sent the same 7 questions to each person and they replied in writing. Everyone agreed to be quoted by initials. Quotes are copied exactly from the chats.

## 1. M.D, VP Technology, DelphianLogic

**Chat:** WhatsApp, 20 Dec 2026.

**Context:** M.D's team is building a learning platform for companies that turns training material (documents, slides, audio, video) into quizzes, explanations and practice scenarios. Claude Haiku 5.5 is their default model; Gemini 3.1 Flash-Lite transcribes audio and video; search embeddings run on a self-hosted open-source model. The product is still in development, so current spend fits inside free credits.

**What they said:**

- On switching models: "We move a task to a cheaper model only after testing shows the quality holds up for that task."
- On caching and batch, which they now use: "To be honest, we didn't know about these at first, and many developers and architects we talk to still don't."
- On trusting a "70% cheaper" suggestion: "A 70% saving only helps if the quality stays acceptable." They would also need to know whether their prompts work on the new model without rewriting.
- On the bill: providers report token counts but "You have to take the figure on trust and pay it."

**Most surprising:** a VP of Technology at a team already optimising costs said they hadn't known about caching and batch pricing at first, and that many architects still don't. The two levers that need no quality trade-off are the least known.

**What I changed:** each result line now has a "Show the maths" section that lists every number behind the estimate (tokens, price per million, cached share, batch share), so the figure can be checked instead of trusted. The top-3 options also remind users to check whether their prompts need changes.

## 2. T.G, Software Developer

**Chat:** WhatsApp, 20 Dec 2026.

**Context:** T.G uses OpenAI models through Azure AI Foundry for document understanding, RAG and conversational AI. Main model: GPT-4o mini, chosen for cost, latency and reliability after comparing it with Mistral Small 3.2, Amazon Nova Lite, Gemini 2.0 Flash-Lite and GPT-4.1 mini. Monthly API budget: about ₹5,000–15,000 (written as "5–15" in the chat, meaning thousands of rupees).

**What they said:**

- On batch pricing: "I don't use batch pricing because my workload is primarily real-time and latency-sensitive."
- On a tool suggesting a cheaper model: they'd be open to it with comparable quality and latency shown, because "It would save me a lot of manual testing."
- On the bill: "With RAG, you're also repeatedly sending retrieved context, which makes estimating the cost of an entire conversation tricky."
- On what they want: "I'd love a tool that helps estimate API costs before scaling a product, ideally showing projected monthly expenses, cost per user, and potential savings from switching models or optimizing prompts."

**Most surprising:** with a modest budget today, T.G's worry isn't the current bill but predicting it as the product grows, because RAG resends context on every message.

**What I changed:** an optional "active users per month" field. When filled in, the results show cost per user now and after optimisation, which is the number T.G asked for when planning to scale.

## 3. H.K, Director, NV Analytical Solutions

**Chat:** Telegram, 22 Dec 2026.

**Context:** H.K's company uses LLMs for customer-support auto-responses, internal RAG over documentation, code review and meeting-transcript summaries. Models: GPT-4o and GPT-4o-mini, Claude 3.5 Sonnet and Haiku, and Gemini 1.5 Flash for high-volume simple tasks. Spend: about $100–200 a month across providers.

**What they said:**

- After moving simple tasks to smaller models: "quality drop was negligible, and latency improved."
- On trusting a cheaper model: "I'd want to A/B test on a small slice of traffic first, not flip a switch globally."
- On the bill: "Attribution. It's hard to tell which feature or customer is driving cost—just a big aggregate number per provider."
- On missing controls: "We've had surprise spikes from a runaway loop in dev."

**Most surprising:** they use caching and batch, but haven't rolled batch out everywhere because the setup takes engineering time. Cost isn't the only barrier; effort is too. They also said embedding and vector-store costs grew faster than expected, which ShrinkYourBills doesn't cover yet.

**What I changed:** each result line now shows its share of the total bill, and the lines are ordered by cost, so the most expensive feature is at the top. Recommendations now suggest rolling out a cheaper model on a small slice of traffic first.

## What the three conversations have in common

- **Nobody switches on a price alone.** All three want proof on their own tasks first. ShrinkYourBills can't test quality for them, so it shows trade-offs, labels quality tiers with their sources, and recommends a small rollout instead of claiming a switch is safe.
- **Caching and batch are under-used,** for different reasons: not knowing about them (M.D), real-time workloads (T.G), and setup effort (H.K).
- **People want to understand the bill, not just see a total:** how tokens turn into cost (M.D), cost per user (T.G), and cost per feature (H.K).

Thanks to M.D, T.G and H.K for taking the time to answer in detail.
