# Customer conversations

Two genuine customer discovery conversations took place on December 21, 2026. Each included approximately 30 minutes of active discussion. The brief specifies 10–15 minutes per conversation. Neither participant’s responsibility for LLM API payments was confirmed.

## Interview details

Both participants gave permission to document their conversations. A and B are anonymous labels. Permission to publish identities or verbatim quotations publicly was not confirmed.

| Field | Participant A | Participant B |
|---|---|---|
| Name or initials | Not disclosed | Not disclosed |
| Conversation window | 1:01 PM–2:28 PM, with extended gaps between messages | 7:13 PM–7:43 PM |
| Active discussion | Approximately 30 minutes | Approximately 30 minutes |
| Background | Computer Science graduate | Not confirmed |
| Role | Not confirmed | Not confirmed |
| Company stage | Not confirmed | Not confirmed |
| Actual monthly LLM API spend | Not confirmed | Not confirmed |
| Payment responsibility | Not confirmed | Not confirmed |
| Documentation permission | Explicitly granted | Explicitly granted |
| Public permission for identity and quotes | Not confirmed | Not confirmed |

## Conversation 1 — Participant A

### Main interview summary

An enterprise model user already tracks usage and cost over multiple time periods. Despite that dashboard, data-intensive work is hard to diagnose because the user cannot attribute consumption to individual messages, API calls and tools.

The dashboard can show how much the user spent over a period. Within a single conversation, however, the user still cannot tell which step accounted for the cost. Comparing totals across time periods leaves the same question unanswered. Even a chart showing the total cost of a chat would leave the contribution of each message and tool call unclear.

TokenTuner currently estimates aggregate workloads using request volumes and average input and output token counts. Those averages can help explain the estimated monthly cost of a workload. They cannot show the actual input and output tokens for a particular message or how much of a chat’s cost came from a tool call. That distinction matters when deciding whether the current calculator can answer the user’s question.

The user expressed interest in exploring TokenTuner. The discussion identified a question to investigate, without establishing whether the user found the application useful in practice.

**Direct quotes and transcript.** Not disclosed to protect the participant’s privacy.

**Most surprising discovery.** Even with a cost dashboard, the participant could not identify the expensive step in a conversation.

**Product implication.** Investigate whether linking each message’s token counts and cost to its API and tool calls would help explain an expensive chat.

**Actual product change.** No implemented change is attributed to this conversation.

**Future testing.** The participant planned to explore TokenTuner. No hands-on evaluation was reported.

## Conversation 2 — Participant B

### Main interview summary

Participant B uses Copilot for a second opinion on code changes, for test cases and for questions about the application. Dedicated Claude or OpenAI subscriptions are also available. He usually keeps the default model because, in his words, “that gets my job done”.

His organization shows credit usage in the IDE and on GitHub, assigns usage tiers and sends reminders. He does the coding himself, stays within his credits and reports no personal difficulty controlling costs because he uses AI sparingly. The $100 and $250 figures describe credit tiers. His actual monthly API spend and responsibility for the bill were not established.

He thought teams that use AI more heavily might save money with TokenTuner. Asked what he would look for, he said, “a balanced one with good output quality and savings”. He also made clear that “i personally didn't use it”. He agreed to try TokenTuner and share feedback later.

The surprising detail was that usage alerts encouraged him to request an upgrade even though he personally felt little pressure to optimize. A useful question for a future trial is whether a team approaching its limit would compare model quality and cost before requesting a larger allowance. No product change is attributed to this conversation.

**Direct quotes.** The summary includes three verbatim excerpts. The supporting transcript preserves all seven responses.

**Most surprising discovery.** Email reminders at 50% or 70% usage encouraged an upgrade request even though the participant stayed within the credit allocation.

**Product implication.** A future trial could test whether heavier users would compare cost and output quality before requesting a higher credit tier.

**Actual product change.** No implemented change is attributed to this conversation.

**Future testing.** He agreed to try TokenTuner when available and share feedback. He replied, "would love to, just let me know when it's available."

### Supporting transcript

<details>
<summary>Seven questions and responses</summary>

**Q1. How do you currently use LLMs in your work or projects?**

> "We use LLM's through copilot subscription and also can take a dedicated subscription like claude or open AI, and my usage will be mostly to verify my code changes review you can say and asking it to writing test cases"

**Q2. Do you face challenges with your allocated credits and usage?**

> "For me personally I don't run out of the credits that are assigned to me as I do the coding part and see AI as a reviewer and refer if I have any doubts about the story or the application, we do have a tier system where based on the usage we will be assigned like 100$ tier and if we exceed the limit we will get a 250$ teir"

**Q3. How do you monitor usage?**

> "Yeah, usually we use the copilot integration in the IDE'S which shows you how much you have utilised the given credits and also we can see it on our organisation GitHub account as well the percentage and stuff"

Participant B also receives personal email reminders at 50% or 70% usage prompting him to request a tier upgrade.

**Q4. Do you compare model pricing and capabilities before choosing models?**

> "We have the freedom to choose whichever model we want but I usually go with the default settings as that gets my job done"

**Q5. Do you face challenges controlling LLM costs or choosing cost-effective models?**

> "Personally nothing as such, as I don't depend much on the AI."

**Q6. Could a tool like TokenTuner help developers and teams that rely heavily on LLMs?**

> "I am not sure exactly what the tool does, i personally didn't use it, but i think it would help teams reduce cost overall as there are people who use AI extensively as well."

**Q7. What would matter when evaluating such a tool: cost savings, output quality, or both?**

> "a balanced one with good output quality and savings"

</details>

## Third Customer Conversation – Outreach Status

I contacted several additional people to arrange a third conversation. By submission preparation on December 21, 2026, I had received no confirmed response and could not complete a third interview ahead of the 11:59 PM IST deadline.

**Requirement unmet.** Only two of the three required conversations were completed.
