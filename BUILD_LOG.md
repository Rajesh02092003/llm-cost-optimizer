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

- MVP 2 production verification is still pending.

**Tomorrow:**

- Review MVP 2 implementation.
- Complete production verification.
- Proceed to MVP 3 — Deterministic Cost Engine.

### Day 4 — 2026-12-19

**Hours worked:** 3

Shipped Today:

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

Stuck On:

- MVP 2 production verification is still pending.
- GitHub push initially encountered a network connection issue.
- MVP 3 cost optimization logic is not yet fully completed.

Learned:

- Reviewed deterministic LLM cost calculations.
- Learned how prompt caching and batch processing affect monthly costs.
- Worked with model pricing and downgrade selection.
- Practiced TypeScript checks and Git version control.

Tomorrow:

- Complete MVP 2 production verification.
- Continue and complete MVP 3 cost optimization.
- Implement routing savings and committed capacity calculations.
- Start MVP 4 results and recommendations UI.
