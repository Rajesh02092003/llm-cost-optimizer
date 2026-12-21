# TokenTuner build log

**Total hours worked:** Approximately 31 hours. The December 17 entry is an estimate.

The assignment was shared on December 15, 2026 and due December 21 at 11:59 PM IST. The six-day interval includes seven calendar dates when both the release and deadline dates are counted. This log retains both dates and the December 18 day off.

Entries describe work and plans as of each day. Git records the initial scaffold on December 15 (`24a4ec5`) and the first custom form on December 16 (`56afd2e`). The form work below follows the day recorded by the developer.

## Day 1 — 2026-12-15

**Hours worked:** 3

**Shipped today:**

- Set up the Next.js project with TypeScript, Tailwind CSS, ESLint, and App Router.
- Created the initial LLM Cost Optimizer homepage.
- Added the AI Provider dropdown with six provider options.
- Added Monthly Requests, Average Input Tokens, and Average Output Tokens fields.
- Implemented React state connections for the form inputs.
- Added provider-dependent Model dropdown logic.
- Initialized Git, created the initial commit, and pushed the project to a public GitHub repository.

**Learned:**

- JavaScript variables and JSX.
- React components and useState.
- Conditional rendering using the && operator.
- Controlled inputs, event handling, and form basics.
- Basic Git workflow: staging, committing, remote setup, and pushing.

**Stuck on:**

- Faced and resolved initial UI and development issues while setting up the form and model selection.

**Tomorrow:**

- Continue developing the workload form based on the assignment requirements.
- Add support for multiple workload entries and remaining required input fields.

## Day 2 — 2026-12-16

**Hours worked:** 6

**Shipped today:**

- Implemented multiple workload entries with Add and Remove functionality.
- Added workload form validation and localStorage persistence.
- Integrated Groq API for Plain-English AI workload intake.
- Implemented Zod schema validation for AI-generated responses.
- Added inferred-value identification and review/edit functionality.
- Implemented API error handling and input length validation.
- Integrated Upstash Redis for rate limiting and daily LLM budget protection.
- Added the $5 daily LLM budget cap.
- Created and updated PROMPTS.md, MODEL_TIERS.md, and PRICING_SOURCES.md.
- Successfully tested the application build and pushed implementation changes to GitHub.

**Learned:**

- React state management and form handling.
- Next.js API routes and frontend-backend communication.
- Zod schema validation and structured JSON responses.
- Groq API integration and Redis-based rate limiting.

**Stuck on:**

- Faced and resolved AI intake validation and UI visibility issues.
- Production-level API verification was still pending.

**Tomorrow:**

- Complete MVP 2 production verification.
- Add automated tests.
- Start MVP 3 — Deterministic Cost Engine.

## Day 3 — 2026-12-17

**Hours worked:** Approximately 1

**Shipped today:**

- Installed and configured Vitest for automated testing.
- Added the test script to package.json.
- Created intake-schema.test.ts for AI intake schema validation.
- Added tests for valid and invalid LLM responses.
- Successfully executed both automated tests (2/2 passed).
- Created TESTS.md to document project testing.

**Learned:**

- Basics of automated testing using Vitest.
- Writing test cases for Zod schema validation.
- Running automated tests using npm scripts.

**Stuck on:**

- MVP 2 production verification was pending at the end of this day.

**Tomorrow:**

- Review MVP 2 implementation.
- Complete production verification.
- Proceed to MVP 3 — Deterministic Cost Engine.

## Day 4 — 2026-12-18

**Hours worked:** 0

**Shipped today:** Personal day off.

**Learned:** —

**Stuck on:** —

**Tomorrow:** Resume project work.

## Day 5 — 2026-12-19

**Hours worked:** 3

**Shipped today:**

- Reviewed MVP 2 implementation.
- Completed MVP 2 functional testing.
- Verified multiple workload extraction and validation.
- Tested AI-generated workload editing and applying changes.
- Tested API input validation, malformed JSON handling, and character limits.
- Successfully completed TypeScript checks.
- Created src/lib/cost_engine.ts.
- Added model pricing data for multiple LLM providers.
- Implemented monthly cost calculation.
- Added prompt caching and batch processing calculations.
- Implemented model downgrade selection based on quality requirements.
- Created Git commits for the cost engine.

**Learned:**

- Reviewed deterministic LLM cost calculations.
- Learned how prompt caching and batch processing affect monthly costs.
- Worked with model pricing and downgrade selection.
- Practiced TypeScript checks and Git version control.

**Stuck on:**

- MVP 2 production verification was pending at the end of this day.
- GitHub push initially encountered a network connection issue.
- MVP 3 still needed routing and commitment calculations.

**Tomorrow:**

- Complete MVP 2 production verification.
- Continue and complete MVP 3 cost optimization.
- Implement routing savings and committed capacity calculations.
- Start MVP 4 results and recommendations UI.

## Day 6 — 2026-12-20

**Hours worked:** 9

**Shipped today:**

- Completed verification and refinement of MVP 3 — Cost Optimization Engine.
- Verified workload cost calculations, model downgrade recommendations, batch pricing, easy-request routing, prompt caching savings, DeepSeek off-peak pricing, committed capacity, and optimization waterfall logic.
- Reviewed calculation accuracy, validation rules, edge cases, and prevention of double-counting optimization savings.
- Completed verification and UI refinements for MVP 4 — Results Dashboard.
- Verified current versus optimized costs, monthly and annual savings, optimization breakdowns, recommended models, alternative options, and Meterline call-to-action.
- Reviewed results presentation, responsiveness, readability, and workload scenarios.
- Verified single-workload and multiple-workload scenarios, low-savings and high-savings cases, and AI intake failure handling.
- Ran the available automated tests successfully and verified the production build.
- Verified the Groq API integration with a successful HTTP 200 response.
- Verified the Upstash Redis integration and tested rate limiting: the first 10 requests were allowed and the 11th request was blocked.
- Verified the daily $5 LLM budget protection and budget reservation logic, including the expected 228-unit reservation.
- Cleaned up temporary Redis test keys after verification.
- Prepared the MVP 5 Supabase database migration for atomic lead and report persistence.
- Implemented and executed the PostgreSQL RPC function `public.save_lead_and_report(jsonb, jsonb)` successfully.
- Added idempotency handling and addressed an edge case involving reports with a missing lead association.
- Verified database function permissions: `service_role` can execute the function, while `anon` and `authenticated` roles cannot.
- Reviewed Git history and confirmed commits across five distinct calendar days: December 15, 16, 17, 19, and 20.
- Completed the day's Git commit and confirmed that the working tree is clean.

**Learned:**

- How to validate cost optimization calculations across different workload scenarios.
- How optimization strategies such as caching, batching, and model routing affect estimated LLM costs.
- How to test API rate limits and enforce a daily LLM spending limit using Redis.
- How PostgreSQL transactions, RPC functions, idempotency, and database permissions support secure data persistence.
- The importance of testing both successful and failure scenarios before deployment.

**Stuck on:**

- MVP 5 had the form, database migration, storage and email helpers. The lead API still needed integration and live delivery verification.
- The public report page and retrieval helper existed. Sharing controls, public data filtering and the dynamic preview route still needed completion.
- Final application and deployment checks were still ahead.

**Tomorrow:**

- Complete MVP 5 application integration.
- Implement MVP 6 public shareable report URLs and rich link previews.
- Review and implement feasible bonus features.
- Complete final testing, security checks, and documentation.
- Verify all mandatory assignment deliverables and submit the project before the deadline.

## Day 7 — 2026-12-21

**Hours worked:** Approximately 9 (around 10:30 AM–8:30 PM, less approximately one hour of breaks)

**Shipped today:**

- Committed reporting, pricing corrections, the TokenTuner interface, CSV import, comparison and alert infrastructure, tests and assignment documentation (120ad33).
- Fixed the Redis utility lint errors (321aca2) and generated Next.js route types before CI type-checking (2dad166). GitHub Actions passed 189 tests on that commit.
- Recorded a captioned walkthrough on the deployed app. The example estimated a drop from $2,800 to $595 per month. No email was submitted.
- Measured the production homepage with Lighthouse. Mobile scored 97/100/100 and desktop 100/100/100 for performance, accessibility and best practices. Linked the app, demo and evidence in README and TESTS.
- Completed two discovery conversations and kept identifying details and quotes private where publication permission was unconfirmed. Removed the duplicate test script in package.json. The 189-test suite, lint, TypeScript and Git whitespace checks passed after that correction.
- Added optional monthly caching and routing assumptions and a separate comparison against the original model. Bounded streamed request sizes and aligned trusted IP checks. The expanded local suite passed 195 tests and the production build passed (`41478a4`).
- Fixed a review edit that let hexadecimal input drive an estimate behind a blank numeric field. Checked signed reports before streaming so invalid or unavailable pages return HTTP 404. The [final application commit](https://github.com/Rajesh02092003/llm-cost-optimizer/commit/d89eb7d505d21aad6f5bec348c99502834c531ea) passed 206/206 local tests across ten files, ESLint, TypeScript and the production build. [GitHub offline checks](https://github.com/Rajesh02092003/llm-cost-optimizer/actions/runs/50797050182) passed. Local and remote main matched with a clean working tree after the push.
- Confirmed Vercel showed Ready for `d89eb7d`. Checked AI intake, monthly caching and easy-request routing assumptions, saving and opening a public report, sharing and the Open Graph preview in production. Captured screenshots of the assumptions.
- Confirmed receipt in the inbox registered to the Resend account using the testing sender. Delivery to other recipients remains restricted without a verified domain. See [production verification](TESTS.md#production-verification).

**Learned:**

- A local build can hide a missing type-generation step on a fresh CI runner.
- Aggregate savings alone do not explain the cost of an individual model message or tool call.

**Stuck on:**

- Several people were contacted for a third interview. None had replied by submission preparation, so the third conversation remains incomplete. The early intake exchange is documented from recollection without an exact transcript.
- The brief does not specify an easy-request fraction. Assume zero until a user provides one, keep batch and easy traffic disjoint and never add a routing-only comparison to a full switch. DeepSeek has two distinct priced endpoints.

**Tomorrow:**

- Follow up on the outstanding third conversation and review the public links before submission.
