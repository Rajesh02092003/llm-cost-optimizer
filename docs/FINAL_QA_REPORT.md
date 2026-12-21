# TokenTuner final QA report

21 December 2026 · main · 41478a4030218328c15b27dcf1f725adad0ef4ab

## 1. Executive summary

**Both reported defects are fixed and verified locally.** The original 195 tests and 11 new regression cases passed. No deployment was performed during this audit. Sections 2–13 retain the original audit results for the revision above, including the two historical failures. The verification below supersedes those failures for the working tree only.

### Follow-up verification

| Command | Working-tree result |
|---|---|
| `npm test` | PASS · 206/206 tests in 10 files, 0 failures |
| `npm run lint` | PASS · exit 0 |
| `npx tsc --noEmit --incremental false` | PASS · exit 0 |
| `npm run build` | PASS · exit 0, 13/13 static pages, report proxy registered |
| `git diff --check` | PASS · tracked changes, only Windows line-ending notices |

**Numeric input — PASS.** The draft stored raw text that the manual number control could not display, while JavaScript numeric coercion accepted alternate bases. The shared checks in src/lib/workload-numbers.ts now guard AI approval, manual validation, the lead schema and the engine boundary. Missing draft values can still be completed manually. Whole counts use decimal digits and shares allow decimals. No cost formulas changed.

Chrome against the local production build kept the draft editable, showed the input-token error and generated no estimate for `0x100`. Correcting it to 1,500 reproduced $629.60. Nine new cost-engine cases cover eight invalid fields and a missing/zero/fractional control case. A lead API test confirms HTTP 400 without storage or mail for a hexadecimal edit.

**Shared report status — PASS.** With Cache Components enabled, the streamed shell could commit 200 before the page called notFound. The report-only check in src/proxy.ts now verifies the signed snapshot before streaming. It returns a private, non-indexable 404 for malformed, missing or unavailable reports. The additional regression test checks response status, privacy headers and sanitized failure handling.

Local Chrome received 404 for malformed and nonexistent 64-character links and a simulated database outage. The outage retained the retry message. Googlebot and Twitterbot user-agent probes received 404 and noindex for a malformed URL. A valid synthetic report returned 200 with the expected values, metadata and working clipboard link. Its OG image returned 200 at 1200×630. The shared view fit all five widths. External services were simulated. One unrecognized fetch was blocked by the harness.

**Trade-off.** A valid page now reads the snapshot once before streaming and again during rendering. This adds latency and leaves a small window for availability to change between reads. The preflight maps temporary failures to 404 as requested, so HTTP status alone cannot distinguish an outage from a missing report. The audit did not measure live latency or exercise failure paths on the deployed revision.

The checkout was clean before QA and matched origin/main. The [push workflow](https://github.com/Rajesh02092003/llm-cost-optimizer/actions/runs/50787048453) reported success for this revision. The production page was tested separately. Its exact deployed SHA was not established.

### Implementation reviewed

| Feature | Implementation |
|---|---|
| Manual entry, multiple workloads, local restoration, assumptions and results | src/app/page.tsx, src/components/CostResults.tsx, src/lib/workload-labels.ts, src/app/globals.css |
| AI review and comparison | src/components/PlainEnglishIntake.tsx and SpotCheck.tsx, src/app/api/intake and spot-check routes, src/lib/intake-prompt.ts, intake-schema.ts and ai-admission.ts |
| CSV, pricing and recommendations | src/components/CsvImport.tsx, src/lib/usage-csv.ts and cost_engine.ts, catalog and tier documentation |
| Capture, validation, admission and delivery | src/components/LeadCaptureForm.tsx, src/app/api/leads/route.ts, src/lib/lead-schema.ts, bounded-json.ts, lead-rate-limit.ts, lead-store.ts, database.ts and email.ts |
| Atomic save | supabase/migrations/20261220000100_save_lead_and_report.sql |
| Public snapshot, copy, social image | src/lib/report.ts and public-report.ts, src/components/ShareReport.tsx, src/app/reports/[token]/page.tsx and og/route.tsx |
| Price watch, management and worker | src/components/PriceDropSignup.tsx, src/app/alerts/page.tsx, src/app/api/price-drop, alerts and alerts/run routes, src/lib/alert-token.ts and price-alerts.ts |
| Embeddable illustration | public/widget.js |

Reviewed package scripts, lockfile, CI, configuration template, README, architecture, test, pricing, model and submission notes. The stack includes Next.js 16.5.1, React 19.3.1, TypeScript 5.9.3, Tailwind 4, Zod, Upstash and Vitest. No missing dependency blocked offline application checks. Live operation depends on trusted forwarding, public origin, signing material, privileged database access, Redis, inference authorization and a verified sender. Scheduled alerts additionally need protected worker authorization and explicit enablement. Production settings were not inspected.

## 2. Commands and results

Ran in a temporary export of committed files using git archive and tar extraction, with no local secrets or pre-existing generated types. Local Node 26.13.1 and npm 11.20.0 differ from CI Node 24. Generated output stayed outside the project.

| Command | Status | Observed |
|---|---|---|
| `npm ci --no-audit --no-fund` | PASS | Exit 0, 378 packages added. Peer warnings for import, jsx-a11y and React ESLint plugins declaring support through ESLint 9 with ESLint 10 installed. |
| `npm run lint` | PASS | Exit 0 |
| `npx next typegen` | PASS | Exit 0, route types generated before checking |
| `npx tsc --noEmit --incremental false` | PASS | Exit 0 |
| `npm test` | PASS | Exit 0, 10 files, 195 passed, 0 failed, 1.80 s |
| `npm run build` | PASS | Exit 0, 13/13 static pages generated |
| `git diff --check` | PASS | No tracked whitespace errors in checkout before report |

Passed test counts were engine 84, intake schema 2, report flow 12, image 2, CSV 19, spot check 5, intake route 27, price drop 9, leads 23 and alerts 12. Browser checks and standalone numerical comparisons below are additional observations, excluded from 195.

Local browser testing used Playwright with Chrome against the temporary production build. Real client components and Next handlers ran with synthetic service configuration and simulated outbound Redis, Groq, Supabase and Resend responses. An in-memory snapshot supported retrieval. One unrecognized outbound fetch was blocked during the invalid-report sequence. Its destination was not recorded and no visible failure was attributed to it.

## 3. Status by scope

| Status | Scope |
|---|---|
| PASS | Clean checks, catalog arithmetic, traffic reconciliation, ordinary manual and CSV flows, mocked extraction and delivery contracts, valid local report, tested layouts and production homepage Lighthouse |
| FAIL | Non-decimal AI review values survive an empty numeric control, invalid report HTTP status varies by client |
| BLOCKED | Production share retrieval lacked an approved synthetic link. Production writes, real mail, paid inference and alert execution were excluded by safety constraints. |
| NOT TESTED | Actual SQL rollback and concurrency, live Redis atomicity and expiry, provider billing, inbox delivery, platform logs, live social crawlers, physical devices and assistive technology |

## 4. Cost-engine mathematical verification

**PASS within the catalog assumptions.** The independent checks used the checked-in rates, not an external price audit or a benchmark of model quality.

- 76 baseline comparisons across 19 models used one million requests and input/output pairs 0/0, 1/0, 0/1 and 100/200. No discrepancies. The six provider counts were OpenAI 3, Anthropic 3, Google 5, Mistral 3, DeepSeek 2 and Groq 3.
- 3,420 cases covered 19 models × six tasks × three preferences × five batch/easy pairs (0/0, 30/0, 100/0, 0/50, 50/50) × two hit assumptions (0/80%). Each used 100,000 requests, 10,000 input and 500 output tokens, 80% prefix and zero storage hours. Checked same-provider eligibility against task and preference floors, up to three ranked options, lowest eligible cost, discount allocations, finite totals, annual savings and separate committed capacity. No remaining discrepancies. The initial checker omitted routing on retained-model alternatives in 22 comparisons. Accounting for it resolved those differences. 44 options used routing, none was the winner in this matrix.
- Zero input alone produced $2,000 and zero output alone $1,200 for the Astra baseline below. Rejected zero or negative requests, negative or fractional token counts, 922,001 and 1e50 input tokens for that model, invalid model, 101% hits, negative batch and 101% easy. A two-workload browser stress case at ten billion requests rendered.
- A 100% hit assumption on 50,000 eligible requests allowed 49,999 hits after one cold write. One request with 50% batch had no cache benefit. Three requests at that split gave 1.5 batch and 1.5 cache requests with 0.5 hit. These are expected monthly volumes, not integer scheduling guarantees.

### Reproduction of the $629.60 case

One matching reconstruction uses 100,000 monthly GPT-6.3 Astra chat requests at 1,500 input and 500 output tokens, good-enough quality, 80% repeated prefix, 80% hits, no batch, routing or storage hours. The original run’s full inputs cannot be recovered from totals alone. Rates below are dollars per million tokens.

1. List cost is 150 × 8 + 50 × 40 = **$3,200**. Switching to Sol alone costs 150 × 2 + 50 × 10 = **$800**.
2. A 1,200-token prefix clears the 1,024-token minimum. Of 150 million input tokens, 120 million repeat. Hits account for 96 million, cold writes for 24 million and ordinary input for 30 million.
3. Cost is 96 × 0.10 + 24 × 2.50 + 30 × 2 + 50 × 10 = **$629.60**. The $12 premium is 24 × (2.50 − 2), already included. Storage adds $0.
4. Caching saves 96 × (2 − 0.10) − 12 = **$170.40**. With $2,400 switching savings, monthly savings are **$2,570.40**, annual **$30,844.80**. The separate 20% commitment scenario uses the selected model’s $800 standard cost, saves $160 and costs $640, $10.40 above the winning allocation. It is not stacked.

**100% cache path is consistent.** It measures requests considered for caching. Only 80% × 80% = 64% of input tokens receive the hit price. See src/lib/cost_engine.ts lines 102–155, 236–379 and src/components/CostResults.tsx lines 246–262.

## 5. Caching and routing scenarios

**PASS.** Same Astra volumes as section 4. A–C, G and I use chat with good-enough quality. D–F and H use classification with cheapest-that-works to permit Luna. Rows E and F illustrate why a requested route can be absent from the winner. All shares are percentages. All costs and savings are monthly USD, shown before display rounding. Every row assumes zero storage hours and $0 storage cost.

| Case | Prefix / hit / easy | Winner | Batch | Cache path | Regular | Routed | Sum | Hits / misses |
|---|---|---|---:|---:|---:|---:|---:|---|
| A Off | 0/0/0 | Sol | 0 | 0 | 100 | 0 | 100 | 0/0 |
| B Below threshold | 60/80/0 | Sol | 0 | 0 | 100 | 0 | 100 | 0/0 |
| C Eligible | 80/80/0 | Sol | 0 | 100 | 0 | 0 | 100 | 80000/20000 |
| D No routing | 80/80/0 | Luna | 0 | 100 | 0 | 0 | 100 | 80000/20000 |
| E Routing requested | 0/0/50 | Luna | 0 | 0 | 100 | 0 | 100 | 0/0 |
| F Combined | 80/80/50 | Luna | 0 | 100 | 0 | 0 | 100 | 80000/20000 |
| G Chat floor | 80/80/50 | Sol | 0 | 100 | 0 | 0 | 100 | 80000/20000 |
| H Combined plus batch | 80/80/50 | Luna | 30 | 70 | 0 | 0 | 100 | 56000/14000 |
| I Chat plus batch | 80/80/0 | Sol | 30 | 70 | 0 | 0 | 100 | 56000/14000 |

| Case | Write premium | Cache saved | Batch saved | Routed saved in winner | Separate routing-only saving | Optimized cost |
|---|---:|---:|---:|---:|---:|---:|
| A | 0 | 0 | 0 | 0 | 0 | 800 |
| B | 0 | 0 | 0 | 0 | 0 | 800 |
| C | 12 | 170.40 | 0 | 0 | 0 | 629.60 |
| D | 0.60 | 8.04 | 0 | 0 | 0 | 31.96 |
| E | 0 | 0 | 0 | 0 | 1580 | 40 |
| F | 0.60 | 8.04 | 0 | 0 | 1580 | 31.96 |
| G | 12 | 170.40 | 0 | 0 | 0 | 629.60 |
| H | 0.42 | 5.628 | 6 | 0 | 1580 | 28.372 |
| I | 8.40 | 119.28 | 120 | 0 | 0 | 560.72 |

B has only 900 repeated tokens. G cannot route to a tier below its quality floor. Luna costs $40 before levers. Switching the whole classification workload beats routing half from Astra. The UI displayed $0 routing in F and explicitly warned against adding the standalone $1,580 saving.

### Retained Astra alternatives with actual routing

| Case | Batch / cache / regular / routed % | Hits / misses | Premium | Cache saved | Batch saved | Routing saved | Cost |
|---|---|---|---:|---:|---:|---:|---:|
| E | 0/0/50/50 | 0/0 | 0 | 0 | 0 | 1580 | 1620 |
| F | 0/50/0/50 | 40000/10000 | 24 | 340.80 | 0 | 1580 | 1279.20 |
| H | 30/20/0/50 | 16000/4000 | 9.60 | 136.32 | 480 | 1580 | 1003.68 |

All three sum to 100%. H reconciles as 3200 − 480 − 1580 − 136.32. No overlapping allocation was observed. The calculator rejected 60% batch plus 50% easy.

## 6. AI intake and form verification

| Check | Status | Observation |
|---|---|---|
| Natural-language support workload | PASS | Mocked provider reply reached editable review. Extraction button disabled while pending. Edited 1,500 to 1,550, approved into manual fields and confirmed calculation still required submission. |
| Incomplete response | PASS | Missing provider, model, requests and both token counts showed five Missing indicators. Task was separately Inferred. Model stayed disabled without provider. |
| Invalid request and provider output | PASS | Malformed request JSON, empty object and empty description returned 400. Invalid structured reply returned 422 with manual fallback. Route tests exercised malformed provider output, schema rejection, timeouts including stalled response and refusal paths. |
| Manual form | PASS | Blank submission showed nine errors. Provider change cleared dependent selections. Zero requests produced a positive-whole-number error. Negative input and excessive output rejected. Zero output accepted. |
| Non-decimal review edit | FAIL | Blank-looking manual field still priced. See finding 1. |
| CSV and browser restoration | PASS | 150M input and 50M output across 100,000 requests imported as 1,500/500 and reproduced $629.60 with matching assumptions. Reload restored a separate two-line case with 50% easy and Anthropic selection. |
| Real extraction quality | NOT TESTED | Controlled responses verify the application contract only. |

## 7. API and database integration

| Area | Status | Evidence and scope |
|---|---|---|
| Intake and spot check | PASS | Route suites exercised validation, bounded requests, rate and budget failures, separate reservations and withholding the second call when admission failed. |
| Lead API | PASS | Tests rejected forged totals, UI identifiers, invalid contact fields, foreign origins, oversized bodies and invalid models. Server recalculated the snapshot. |
| Save and retry | PASS | Real handler with simulated backend submitted one atomic RPC and patched the associated report. Tests covered unreadable success, lost status update, same provider key on retry, concurrent sent state, expired retry window and skipping an already sent email. |
| Failure isolation | PASS | Simulated save failure yielded 503 and no mail. Redis admission failure blocked persistence. A mail-claim outage preserved the saved report. |
| Price drop and alerts | PASS | Synthetic signup returned 200 and displayed confirmation. Price-drop and alert suites passed. No scheduled delivery exercised. |
| Database guarantees | NOT TESTED | Migration review found a combined lead/report function, key locking and retry checks. A mocked RPC cannot establish deployed grants, RLS, rollback, lock contention or unique-constraint behavior. |

## 8. Lead capture and report sharing

- **PASS** Empty or malformed email blocked submission before the RPC. Email alone and a filled form with company, role and spend band succeeded separately. Pending submission disabled the button and email field. A 201 response corresponded to one simulated save at $629.60 and one simulated mail acceptance containing the link.
- **PASS** Simulated sender rejection (403) still returned 201 for the saved report, explained the restriction and retained its link. Timeout and concurrent-send paths were exercised in tests. No real mail was sent.
- **PASS** Clipboard matched the returned link. With clipboard unavailable the selectable fallback appeared. Local retrieval with test-origin mapping returned 200. The page showed original and recommended models, 100,000 requests, 1,500/500 tokens, $3,200, $629.60 and $170.40. These were sampled fields, not an exhaustive comparison of every rendered value.
- **PASS** Synthetic identity markers and internal fields were absent from inspected public HTML. Tests also covered nested privacy filtering. Canonical and OG links matched the snapshot, Twitter used summary_large_image and the image returned a real 1200×630 PNG. Twitterbot simulation saw head metadata, private/no-store and no-referrer.
- **PASS** A simulated unavailable backend displayed a temporary failure. Tampered and malformed links exposed no report and showed missing-page UI. Invalid OG returned 404.
- **FAIL** Missing-page HTTP status for ordinary clients. See finding 2.
- **PASS** Classification F plus an Anthropic Sonnet line gave $4,000 → $831.96. The Meterline prompt appeared. No booking destination was configured in the isolated build. The low case offered price signup. At $49.995, $50, $1,000 and $1,000.005 unrounded savings the observed states were low, neither, neither and high. Rounding can make a boundary look surprising.

## 9. Read-only production smoke test

[Production homepage](https://token-tuner-app.vercel.app/) loaded in Chrome. The interactive smoke session allowed only same-origin GET requests. Lighthouse ran separately against the public homepage.

| Check | Status | Observation |
|---|---|---|
| Navigation and manual entry | PASS | Enter manually changed the fragment. Provider and workload controls worked. |
| Estimate and assumptions | PASS | Astra chat, good-enough, 100,000 requests, 1,000/500 tokens, no prefix and 30% batch produced $595 optimized. Monthly assumptions were present. Detailed scenario checks used the local build. |
| Responsive estimate | PASS | Document width matched each requested viewport. |
| Existing production report | BLOCKED | No approved synthetic production URL available. Creating one would require a write. |
| Live save, inference, delivery and worker | BLOCKED | Excluded to protect production data and service budgets. |

## 10. Security and privacy

- **PASS within inspected scope.** Git tracked the example configuration only among environment files. Targeted tracked-source scans found no matching known key prefixes or private-key markers. Service credentials are read in backend helpers and handlers. No actual credentials were used for local integration simulation. Exhaustive history, production bundles and operational logs remain **NOT TESTED**.
- **PASS for simulated admission.** Lead limits admit five attempts per network and three per recipient per hour. Tests exercised the last allowed requests, rejection including a new recipient on an exhausted network, trusted bucket separation and dependency failures. Development uses a shared loopback bucket. Production depends on the hosting proxy replacing the trusted address header and preventing direct spoofed access. Missing trusted production addresses fail closed.
- **PASS for code and simulated budget paths.** Intake limits text to 4,000 characters, payload to 32 KiB and rate to ten per hour. The Redis script checks and reserves against a UTC-day $5 ceiling in 1/10,000-dollar units. Intake reserves 228 units per call, rounding up for full input and capped completion without refunds. Spot checks also reserve before inference. Refusal and unavailable checks stop calls. The cap depends on correct rates, token bounds and shared durable counters. Live billed spend was not verified.
- **PASS for tested report controls.** Signature checks, stored hash matching, response allowlisting and generic error handling prevented disclosure in tested cases. A link holder can read workload economics. Keep real report links out of public evidence and logs. No production retention or log-redaction audit was performed.

## 11. Responsive and accessibility checks

| CSS width | Production calculator scroll width | Local AI review, expanded assumptions, results and share |
|---:|---:|---|
| 320 | 320 | PASS |
| 375 | 375 | PASS |
| 768 | 768 | PASS |
| 1024 | 1024 | PASS |
| 1440 | 1440 | PASS |

No horizontal document overflow or measured overflow of sampled buttons, descriptions, headings or paragraphs in local checks. Large multi-line estimates also fit. Sample heading sizes were 23.2px at 320 and 28.8px at desktop size. The first Tab reached Skip to content. Tab from easy share reached Add, sampled inputs had labels or accessible names, and submit, approve, copy and retry controls worked. In a body embed, the widget’s reduction slider responded to ArrowRight from 10% to 11%, changing $100 to $110 on $1,000. An initial head injection left it hidden and unchanged, so placement matters.

### Fresh production Lighthouse 13.9.1

| Profile, UTC on 21 December | Performance | Accessibility | Best practices | Targets 85 / 90 / 90 |
|---|---:|---:|---:|---|
| Mobile 11:45:01 | 95 | 100 | 100 | PASS |
| Desktop 11:45:14 | 100 | 100 | 100 | PASS |

Command with the temporary output path abbreviated, repeated with `--preset=desktop` for desktop.

```text
lighthouse https://token-tuner-app.vercel.app/ --chrome-flags="--headless=new --disable-extensions" --only-categories=performance,accessibility,best-practices --output=json --output-path=<temporary-path> --quiet
```

Mobile total blocking time was 250 ms. Estimated unused JavaScript was about 58 KiB mobile and 51 KiB desktop. These are single homepage lab runs. They do not establish field performance, every dynamic contrast state, screen-reader compatibility, visual quality of every native dropdown or behavior in Safari and Firefox.

## 12. Reproducible findings

### 1. High priority · A blank-looking field can affect a financial estimate · FAIL

In a valid synthetic Astra draft with 100,000 requests and 500 output tokens, edit input tokens to `0x100`, approve, inspect the blank manual field and submit. The page generated results with **$2,204.80** current spend. That equals 256 input tokens per request plus the output cost. Direct engine checks also accepted `0b11` as three tokens.

The review uses text controls in src/components/PlainEnglishIntake.tsx lines 326–349. The manual number control in src/app/page.tsx lines 283–291 cannot display that string, but application state retains it. src/lib/cost_engine.ts lines 103–115 uses Number before integer checks. src/lib/lead-schema.ts lines 5–22 accepts workload strings and relies on downstream validation. The browser reproduction stopped at estimation. Persistence of this malformed case was not tested.

### 2. Medium priority · Invalid public report can be a soft 404 · FAIL

Open a malformed report path or alter a valid test signature. Chrome displayed missing content with HTTP 200. Mozilla and Googlebot requests for an invalid path returned 200 with noindex, while Twitterbot returned 404 with noindex. No private data was returned.

In src/app/reports/[token]/page.tsx lines 9–18 and 62–66, the missing-report decision occurs inside a Suspense boundary. Streaming can commit the success status before notFound runs. The differing client responses are consistent with this mechanism. This is a status and monitoring issue, with no demonstrated access bypass.

## 13. Minimal fixes for review

1. Validate decimal syntax before coercion in a shared parser. Require whole decimal digits for counts and allow supported decimal shares. Reject invalid review edits visibly before handoff and enforce the same contract during server recomputation. Test hexadecimal, binary, empty input, valid zero tokens and fractions in appropriate fields.
2. If a strict HTTP 404 is required, resolve invalid or missing snapshots before the first response flush. Preserve temporary-failure handling and privacy headers. Assert HTTP status, noindex and absence of data for invalid paths with browser and crawler user agents.
3. Optional clarity improvements include explaining the cached token fraction alongside request share and showing extra precision near CTA boundaries. Track dependency peer warnings separately. No pricing or routing change is indicated.

## 14. Remaining assignment and release checks

- **Outstanding evidence.** The original audit recorded one conversation. At submission preparation, two genuine conversations had taken place. Additional outreach produced no confirmed response, so the third interview remains incomplete. Both participants permitted documentation. Public quotation rights and responsibility for LLM API payments remain unconfirmed.
- **Catalog scope.** DeepSeek has two distinct priced endpoints. Pro meets a level-2 minimum and Flash qualifies at level 1. Arithmetic checks do not establish current external pricing or benchmark equivalence.
- **Subsequent production checks.** The developer confirmed Vercel Ready at `d89eb7d`, AI intake, monthly assumptions, report saving and sharing, the Open Graph preview and inbox delivery to the registered Resend account only. See [the release record](../TESTS.md#production-verification). The earlier BLOCKED entries describe this audit’s scope.
- **Operational follow-up.** Verify trusted forwarding, database privileges and concurrent retries, Redis expiry and budget enforcement separately. Verify a custom sender domain before general email delivery. Confirm any booking destination and keep scheduled alerts disabled until approved.
- **Submission materials.** Recheck public repository, screenshots, demo playback, documentation links and required evidence from a signed-out session. This QA run did not certify the full submission package or independently repeat the assignment PDF audit.

## 15. Final readiness assessment

**Both fixes passed local verification.** Customer evidence and final submission checks remain open. See section 14 for the scope of later production checks. Passing automated tests and homepage scores cannot establish live service delivery.
