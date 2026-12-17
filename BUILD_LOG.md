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

- Implemented the workload form with multiple workload entries, add/remove functionality, input validation, and localStorage persistence.
- Integrated Groq-powered AI intake to convert plain-English workload descriptions into structured data.
- Added Zod schema validation for AI-generated responses.
- Implemented inferred-value indicators and editable workload previews before applying extracted data.
- Added API error handling, input length validation, and malformed JSON handling.
- Implemented production rate limiting and a daily LLM API spending limit using Upstash Redis.
- Created and refined `PROMPTS.md`, `MODEL_TIERS.md`, and `PRICING_SOURCES.md`.
- Installed and configured Vitest for automated testing.
- Added two automated tests in `src/lib/intake-schema.test.ts`:
  - Valid LLM responses are accepted by the schema.
  - Invalid LLM responses are rejected by the schema.
- Both automated tests passed successfully (2/2).
- Updated `TESTS.md` with automated test cases and execution instructions.
- Successfully verified the production build.

**Learned:** React state management, API routes, Zod schema validation, Redis-based rate limiting and budget controls, environment variable management, and automated testing using Vitest.

**Stuck on:** Resolved UI visibility and AI intake validation issues. Production-level failure handling and budget protection still need further verification.

**Tomorrow:** Begin MVP 3 — deterministic cost calculation engine, including model downgrades, prompt caching, batch processing, and routing savings.
