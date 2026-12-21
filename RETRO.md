# TokenTuner retrospective

Developer review draft for the Credex assignment.

## 1. The hardest bug and how it was found

One of the hardest bugs to diagnose was a report request that returned HTTP 429 even with a brand-new email address. I tried different addresses and restarted the development server. The error persisted. I asked Codex to check the recipient limit, the IP limit, the recent change to Redis result parsing and the API’s error messages.

The investigation examined the order in which the route performed its checks. The network admission check happened before recipient parsing, so changing the email address alone could not establish whether that first check had passed. A read-only Redis inspection revealed attempts accumulating under a missing-address fallback identity. The local development environment did not have a trusted proxy supplying a client address, so unrelated local requests could share the same counter.

The fix gave localhost a dedicated loopback identity and separated the network and recipient error messages. When the network error came back after a restart, a second read-only check showed that the new counter had also reached its limit. Redis retained the count independently of the development server. The correct next step was to wait for the hourly window to expire.

Another related improvement was checking signing configuration before consuming admission capacity. This made configuration failures easier to identify and avoided charging a request against a limit unnecessarily.

Changing the email tested only one of two limits. Checking which counter the request reached explained why the same symptom could persist after the fix.

## 2. A decision that changed

The decision we reversed was to let the report endpoint accept requests under a shared identity whenever it could not establish a client address.

The initial approach used a shared fallback identity. This ensured that a request without a detected address could not bypass rate limiting simply by omitting network information. However, it also meant that unrelated requests could be treated as the same client. During local testing, this made it difficult to distinguish an individual user's limit from a shared development-environment limit.

The revised approach separated local development behavior from production behavior. Localhost uses a fixed loopback identity, allowing predictable testing with the existing limits. In production, the application requires a trustworthy client address and refuses the operation if the required address information is unavailable.

This approach is stricter about deployment configuration but avoids silently placing unrelated production users into one shared bucket. It also avoids trusting arbitrary client-supplied headers as an abuse-control identity.

The change illustrates a trade-off between convenient fallback behavior and reliable isolation. A fallback can make an application appear more tolerant, but it can also hide a deployment problem or create unexpected shared limits. Keeping the existing rate-limit protections and making the missing-address behavior explicit produced a more predictable design.

The repeated failures with fresh addresses were the reason to reconsider the original decision. I wanted a missing production proxy configuration to be visible without relaxing the five-attempt hourly limit for local testing.

## 3. How the intake prompt evolved

My first attempt at AI intake stalled before there was a model response to evaluate. I had generated and configured the Groq key. The workload form existed in `page.tsx`, but the intake UI, server route and response schema did not. The coding assistant’s first answer assumed those pieces were already in place. I corrected that assumption and asked it to build MVP 2 starting from the page I actually had.

We started again with a server-side Groq route, a separate prompt module, a Zod schema and a component where users could review and edit extracted values before applying them. That gave me a concrete contract to check against the form.

A separate issue came up later. Easy-request share had become a tenth extraction field. We removed it and aligned the prompt and schema on nine required fields. Users can still enter easy traffic as an optional monthly assumption after extraction.

I also had to change how I tested the prompt. One description included instructions and mappings to the application’s internal labels. It gave away the answers I wanted to test. I replaced those hints with ordinary workload details so I could check what the model actually extracted, inferred or left blank.

I don’t have a reliable verbatim record of the early exchange or that test input. These are the changes I can account for without reconstructing a transcript.

## 4. How AI coding tools were used

Credex supplied the assignment brief and product requirements. I worked through the requirements, directed the development of TokenTuner, made product and implementation decisions, reviewed the application and checked the results throughout the project.

During the initial phase, Codex was used for manual application testing and for automating repetitive work. This helped repeat checks more consistently and made it easier to identify recurring failures and regressions. As the project progressed, Codex was also used for targeted implementation assistance and refinements when needed. I remained responsible for deciding what the application should do, directing the work, reviewing the resulting changes and checking whether the functionality met the intended requirements.

I did not treat a passing local test as proof that an external service worked. For example, a simulated email receipt can exercise the application’s success path, but it cannot confirm inbox delivery. I also checked the interface myself after Codex ran browser checks.

One mistake I caught was in a results-page refinement. Codex placed the monthly comparison and savings charts side by side to make them more compact. The browser checks reported no horizontal overflow, but when I reviewed the page the charts felt cramped and some text looked smaller. I asked for more room around the charts, larger financial figures and a layout that made better use of desktop width. The revision put the charts in separate sections and kept the comparison bars at a controlled width. It was a useful distinction between checking whether the page fits and judging whether someone can comfortably read a financial comparison.

## 5. Self-assessment

- **Discipline — 7/10.** I kept a dated build log, worked across the assignment period and reviewed the application as features were added, although some external submission checks still need completion.
- **Code quality — 6/10.** The project uses structured validation, deterministic cost calculations, server-side protections and automated tests, but I want to strengthen my ability to explain and maintain the areas where I relied on implementation assistance.
- **Design sense — 7/10.** I preserved the product’s visual identity and asked for changes to the chart layout and financial typography when the results became difficult to scan, even though the page passed responsive checks.
- **Problem-solving — 6/10.** I compared expected behavior with observed results and directed further investigation when the network limit persisted after a restart, while recognizing that I still need more practice diagnosing these failures independently.
- **Product thinking — 7/10.** I prioritized showing useful estimates before asking for an email and keeping contact details out of shared reports, but more conversations with confirmed API buyers are needed to validate whether those choices address the concerns of people who pay for LLM APIs.
