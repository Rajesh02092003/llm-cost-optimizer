# AI Intake Prompts

## Model

Groq: `openai/gpt-oss-20b`

## Purpose

Convert plain-English descriptions into structured LLM workload data.

## System Prompt

The complete production system prompt is maintained in:

`src/lib/intake-prompt.ts`

The API sends this prompt to Groq as the system message.

## User Prompt

The user submits a plain-English description of their AI workload.

Maximum input length: 4,000 characters.

## Output

The model returns structured JSON containing multiple workloads.

Each field contains:

- `value`: extracted value
- `inferred`: whether the value was inferred rather than explicitly stated

## Validation

The response is validated using Zod in:

`src/lib/intake-schema.ts`

Invalid responses are rejected.

## User Review

Extracted values are displayed for review and editing.
The application only adds them to the workload form after user approval.

## Safety and Cost Controls

- Groq API key remains server-side and is never exposed to the client.
- Maximum input length: 4,000 characters.
- Production rate limit: 10 requests per IP per hour.
- Production daily estimated LLM budget reservation: $5.
- Rate limiting and budget checks use persistent Upstash Redis counters.
- Development mode bypasses production rate and budget checks.
- Each production request reserves an estimated amount toward the daily budget.
- API timeout: 20 seconds.
