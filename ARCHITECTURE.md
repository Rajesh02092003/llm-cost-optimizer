# Meterline architecture · MVP 1–4

```text
Browser → manual form ───────────────────────────────┐
        → description → Next POST /api/intake        │
                         → Upstash admission check   │
                         → Groq JSON → Zod → review ─┘
                                     ↓
                       nine-field workload lines ↔ localStorage
                                     ↓
                   validate → TypeScript engine → React results
```

## Decisions

Next.js App Router keeps Groq and Redis credentials on the server while React updates local estimates without another network round trip. TypeScript shares pricing and model types across validation and results. Tailwind keeps the responsive layout within the existing stack. Zod checks untrusted structured output. Vitest exercises the deterministic engine and mocked route.

The manual and AI paths converge on exactly nine fields. Missing values require review. Migration preserves the original pre-nine-field rows under llm-workloads-before-nine-fields before writing normalized rows to llm-workloads. The backup is local and ignored for estimates. Missing or unreadable storage leaves manual use available.

Published list prices and known limits drive the same-provider search described in PRICING_SOURCES.md. The selected configuration supplies both recommendation and cost. No model call is made to rank options. The nine fields cannot establish actual cache hits, storage duration or easy traffic. Headline savings assign zero to those unknowns. The separate unit examples use one reuse after one cold write and one eligible non-batch request on the original model. They are independent comparisons, never added to the waterfall. The 20% commitment applies only to recommended list prices.

## Latency and spend

Each request accepts up to 4,000 description characters and makes at most one server-side model request with 1,200 completion tokens and a 20-second fetch timeout. Upstash Lua atomically checks 10 attempts per hashed IP per hour and a shared UTC-day budget. Missing configuration or failed admission blocks inference. Trust forwarded IPs only behind a proxy that overwrites the header.

[Groq model table](https://console.groq.com/docs/models) checked 2026-12-20 lists 131,072 context, $0.17 input and $0.36 output per million for GPT-OSS 20B. Reserving even the entire context as input plus the completion cap costs at most $0.02271424, rounded up to $0.0228. At most 219 admissions per UTC day consume $4.9932 in reservations. Failed calls keep their reservation. Use a dedicated key, persistent non-evicting store and shared namespace across instances. Recheck before changing rates or token caps. Existing reservations from the older policy cannot certify the transition day's spend. Manual estimates remain available on refusal.

## At 10,000 reports per day

Manual estimation runs on the client and scales with static delivery. Track anonymous aggregate latency, admission denials and validation failures. Keep a single atomic budget across replicas. The current cap cannot serve 10,000 AI extractions. Preserve manual fallback and consider tighter verified tokenizer-based reservations with atomic settlement against provider usage before increasing throughput. Never increase the daily ceiling implicitly.
