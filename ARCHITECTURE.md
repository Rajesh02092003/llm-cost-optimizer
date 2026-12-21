# Meterline architecture · MVP 1–6

## Fresh Supabase setup

Use an empty Supabase project with PostgreSQL UUID generation, the standard Supabase API roles and the public schema exposed to PostgREST. The tracked [RPC migration](supabase/migrations/20261220000100_save_lead_and_report.sql) expects two existing tables. For a **new project only**, run the following baseline once as the database owner before applying that migration. Existing installations should compare columns, grants and RLS in the dashboard and skip the baseline. It intentionally fails on existing tables.

```sql
begin;
create table public.leads (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  company_name text,
  role text,
  monthly_spend_band text,
  created_at timestamptz not null default now()
);
create table public.reports (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid references public.leads(id),
  access_token_hash text not null unique,
  workloads jsonb not null,
  results jsonb not null,
  current_monthly_cost numeric(14,4),
  optimized_monthly_cost numeric(14,4),
  annual_savings numeric(14,4),
  pricing_version text not null,
  email_status text not null default 'pending'
    check (email_status in ('pending', 'sent', 'failed')),
  email_provider_id text,
  idempotency_key text unique,
  created_at timestamptz not null default now()
);
alter table public.leads enable row level security;
alter table public.reports enable row level security;
revoke all on public.leads, public.reports from public, anon, authenticated;
grant usage on schema public to service_role;
grant select, insert on public.leads, public.reports to service_role;
grant update (email_status, email_provider_id) on public.reports to service_role;
commit;
```

Apply the RPC migration once. Verify the function uses invoker privileges, only the server role can call it among API roles, both tables have RLS with no public policies, and the server role bypasses RLS. Configure the project URL and server secret as described in [README](README.md#server-setup). In isolated staging, verify one atomic save, same-key retry, conflicting retry, report retrieval and email status update before using customer data. The baseline is a setup recipe based on the existing schema and has not been executed in a fresh instance.

## Saving and sharing

The lead route validates the trusted origin and signing configuration before Redis admission. Invalid signing configuration stops before any save. After admission, the server calls `rpc/save_lead_and_report` through the server-only database helper. The RPC locks by submission key, checks the existing lead and snapshot on replay, and inserts both rows in one transaction for a new submission. A conflict returns 409. A missing or malformed receipt does not establish rollback. The route returns SAVE_UNCONFIRMED and skips email until a retry confirms persistence.

The API returns the report URL after confirmed persistence even if the mail claim, send or status update fails. On replay the mail worker rechecks the stored status under the Redis claim, skips sent records and transitions failed to pending conditionally. A lost status update after Resend acceptance can leave the UI unconfirmed. Retrying uses the same provider key and report URL. Database identifiers, provider receipts and contact data are excluded from the API success response.

The optional form validates nine required workload fields, optional scenario inputs and contact data with Zod. POST /api/leads checks origin and streams at most 64 KiB. It accepts 1–50 rows, up to 100 characters per workload field, email up to 254, company up to 120, role up to 100 and an optional preset spend band. Server calculation uses the same engine as the live estimate. Neither client totals nor UI row IDs are accepted.

Upstash permits five attempts per IP and three per recipient in separate one-hour windows. The IP check precedes validation, so changing email cannot bypass an exhausted network quota. A 429 identifies IP_LIMIT or RECIPIENT_LIMIT. Redis errors and missing trusted addresses return 503. Vercel uses x-vercel-forwarded-for and other ingress must overwrite x-real-ip. Direct localhost development uses one fixed loopback bucket and ignores forwarded headers. Intake, spot-check, price-drop and lead routes use the same trusted address helper. Block direct access to the origin behind a proxy. The JSON readers count bytes even without a length header (32 KiB intake, 4 KiB price-drop and spot-check, 64 KiB leads). Saving never spends Groq budget. AI intake returns 429 before inference when the next reservation would exceed $5, resets at UTC midnight and leaves manual entry available.

The server calls the privileged transactional RPC with a stable submission UUID, snapshot and SHA-256 digest of a deterministic HMAC link token. Matching retries reuse the record. Changed snapshots, including price changes, may produce a conflict. The UUID lasts for unchanged data in the mounted form. Reloading and resubmitting starts a new request.

After commit, Redis claims email processing for 60 seconds. Resend uses the report ID for idempotency. A confirmed provider acceptance records sent, not inbox delivery. Definitive rejections record failed. Uncertain attempts can be retried manually with the same submission within 23 hours of creation. Later ambiguous attempts need operator reconciliation. No background delivery queue is assumed. The link remains usable if email fails.

Page, metadata and PNG use the same digest lookup and constant-time signature comparison. Only results and the server-side signing input are selected. The public projection strips unknown data, maps catalog IDs to trusted names and exposes numeric volumes and costs. Archived IDs have a generic label. Figures are never repriced. Shared URLs are bearer links without expiry. Noindex and no-store do not prevent recipients or social platforms from retaining a copy.

The canonical and Open Graph URLs use APP_BASE_URL. The Twitter large-image card and Open Graph preview reference the same 1200 × 630 PNG at `/reports/[token]/og`. Negative savings are labeled as increased monthly spend. For the report page, [the proxy](src/proxy.ts) checks the signed snapshot before Next.js streams the shell. Missing or invalid reports return HTTP 404. Lookup failures also return 404 with a retry message. A valid page reads the snapshot again during rendering, so availability can change between reads. The image route performs its own lookup and returns 404 for invalid links or 503 for storage outages.

```text
Browser → manual form ───────────────────────────────┐
        → description → Next POST /api/intake        │
                         → Upstash admission check   │
                         → Groq JSON → Zod → review ─┘
                                     ↓
                       workloads and optional assumptions ↔ localStorage
                                     ↓
                   validate → TypeScript engine → React results
```

## Decisions

Next.js App Router keeps Groq and Redis credentials on the server while React updates local estimates without another network round trip. TypeScript shares pricing and model types across validation and results. Tailwind keeps the responsive layout within the existing stack. Zod checks untrusted structured output. Vitest exercises the deterministic engine and mocked route.

Manual, AI and CSV entry converge on nine required fields. Only the visitor can set optional cache-hit percentage, Gemini storage hours and easy-request percentage. The local assumptionsVersion marker prevents silently reactivating stale estimates. Changing provider or model clears those assumptions. Missing values require review. Migration preserves the original pre-nine-field rows under llm-workloads-before-nine-fields before writing normalized rows to llm-workloads. The backup is local and ignored for estimates. Missing or unreadable storage leaves manual use available.

Published list prices and known limits drive the same-provider search described in PRICING_SOURCES.md. The selected configuration supplies both recommendation and cost. No model call is made to rank options. Without additional inputs the engine assigns zero to unknown hits, storage hours and easy traffic. For a monthly split, use the fraction already validated on the smallest eligible tier, disjoint from batch traffic. The remainder stays on the current model in this comparison. Cache hits apply only to the residual allocation and write costs include at least one miss. The selected plan can decline a discount. A routing-only estimate at list rates is presented separately even when a full switch wins. The separate unit examples use one reuse after one cold write and one eligible non-batch request on the original model. They are independent comparisons, never added to the waterfall. The 20% commitment applies only to recommended list prices.

The application uses TypeScript. The embed is standalone browser JavaScript so publishers need no bundler. The manual Redis diagnostic is CommonJS for direct Node execution outside Next.js. It writes temporary keys and is excluded from automated runs.

## Latency and spend

Each intake request accepts up to 4,000 description characters and makes at most one server-side model request with 1,200 completion tokens and a 20-second fetch timeout. Upstash Lua atomically checks 10 attempts per hashed IP per hour and a shared UTC-day budget. Missing configuration or failed admission blocks inference. Trust forwarded IPs only behind a proxy that overwrites the header.

[Groq model table](https://console.groq.com/docs/models) checked 2026-12-20 lists 131,072 context, $0.17 input and $0.36 output per million for GPT-OSS 20B. Reserving even the entire context as input plus the completion cap costs at most $0.02271424, rounded up to $0.0228. With intake alone, at most 219 admissions per UTC day consume $4.9932 in reservations. Failed calls keep their reservation. Use a dedicated key, persistent non-evicting store and shared namespace across instances. Recheck before changing rates or token caps. Existing reservations from the older policy cannot certify the transition day's spend. Manual estimates remain available on refusal.

## At 10,000 reports per day

Manual estimation runs on the client and scales with static delivery. Track anonymous aggregate latency, admission denials and validation failures. Keep a single atomic budget across replicas. The current cap cannot serve 10,000 AI extractions. Preserve manual fallback and consider tighter verified tokenizer-based reservations with atomic settlement against provider usage before increasing throughput. Never increase the daily ceiling implicitly.

For 10,000 saved reports a day, the mean write rate is about 0.116 saves per second. Size for launch bursts by measuring the RPC and mail latency under synthetic load. Keep the transactional write and unique key. Move mail to a durable outbox with bounded concurrency, provider backoff and a reconciliation path for missing acknowledgement. Monitor queue age, duplicate suppression and provider quotas. Measure snapshot size and set a retention policy before increasing storage. These are scaling proposals.

## TokenTuner entry points and delivery

```text
Manual editor ────────────────────────────────────┐
CSV file → local parser → grouped preview ────────┼→ editable workload → estimate
AI text → admission → Groq → schema → review ─────┘                        │
                    optional lead → admission → server recalculation ←───┘
                                      ↓
                          Supabase RPC → report → Resend
                                          ↓
                   signed link → filtered HTML + metadata + OG PNG
```

React and Next.js keep the editable state local and isolate credentialed routes in one TypeScript project. No SDK is needed for parsing. CSV aggregation is a single pass over bounded rows after parsing. Unsupported input rejects the entire preview. The widget is an independent static script using a shadow root. It requires neither React nor a user account. An optional public calendar link can appear above the existing commitment comparison.

Manual CSV mapping holds the bounded table in component memory while the user selects headers. Preview or discard releases that reference. The preview contains only catalog IDs, providers and grouped numbers. Applying it populates the ordinary workload editor. The original table and its extra columns are never written to local storage or included in a report request.

## Live sample comparison

The results panel offers a comparison only for a change between Groq GPT-OSS 120B and 20B. The endpoint checks the configured origin, streams at most 4 KiB of JSON into parsing, validates one workload and recomputes the recommendation. It rejects arbitrary model choices. The text limit is 600 characters. A trusted IP has four inference admissions per hour in a separate bucket. Each sequential call reserves against the same UTC budget key as intake using the same atomic Lua operation. With 512 completion tokens, reservations are $0.0437 and $0.0225 respectively. Each fetch times out after nine seconds. The second reservation can fail after the first call. No partial comparison is presented and no reservation is refunded. The browser renders plain text without saving it in reports.

## Price-drop boundaries

The Redis interest list stays separate. Only the report email includes a management capability bound by domain-separated HMAC to the report UUID and recipient. The URL fragment stays out of HTTP request paths. The management page sends the capability as a bearer header after an explicit click. Redact authorization headers, disable click tracking and never forward the email. Possession of the private link is the ownership proof. It grants no report read access. A leaked link can change consent. The page returns no contact or workload data.

On opt-in the server reads the associated recipient and workloads via a privileged Supabase join. Redis stores the signed binding digest, opt-in time, selected model IDs, effective provider rates and cost baseline. Treat this state as sensitive. Unsubscribing replaces the record with a permanent revocation marker and removes the job. Retain that marker while old links remain valid. No existing interest addresses are enrolled.

A bearer-protected worker rotates at most ten due IDs per invocation with a one-hour lease and stops claiming after 20 seconds. Every four hours gives at most 60 inspections per day, fewer when slow. Scale scheduling before accepting more subscribers. The worker verifies recipient binding and recalculates from stored inputs using the deployed engine without AI or snapshot writes. A digest of effective rates for the same providers and workload sizes identifies changes. Rates include possible alternatives. The message lists up to eight changed entries and old and new totals. Unchanged savings rounded to cents advance the baseline silently.

A conditional Redis write records a pending event before dispatch. Consent is checked again immediately before sending. An already dispatched email cannot be recalled. Acknowledged sends advance the baseline. Ambiguous attempts reuse the event key and message within 23 hours of first dispatch, inside [Resend’s 24-hour window](https://resend.com/docs/dashboard/emails/idempotency-keys). Older pending events fail closed. On a failed run inspect private pending timestamps and the provider receipt, reconcile before clearing a job and never blindly resend. Monitor the queue for delays, expired events, changed ownership and deleted reports. Keep the origin, sender and signing configuration stable during retries.

The standalone widget uses plain JavaScript so publishers can add one script without installing React or a build tool. A shadow tree isolates controls. Its calculation requires no server or tracking.
