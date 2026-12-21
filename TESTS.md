# Test Documentation

## Release checks · 2026-12-21

At [d89eb7d](https://github.com/Rajesh02092003/llm-cost-optimizer/commit/d89eb7d505d21aad6f5bec348c99502834c531ea), **206/206 tests passed in 10 files**. The local release checks passed with `npm test`, `npm run lint`, `npx next typegen`, `npx tsc --noEmit --incremental false` and `npm run build` (13/13 static pages). [GitHub Actions](https://github.com/Rajesh02092003/llm-cost-optimizer/actions/runs/50797050182) passed the offline workflow, which excludes the production build.

The [QA report](docs/FINAL_QA_REPORT.md) preserves the 195-test baseline and the follow-up with 11 regressions. In local Chrome with simulated services, AI review blocked `0x100` before approval. Invalid, missing and temporarily unavailable report pages returned 404. A valid report and its 1200 × 630 preview returned 200. The image endpoint independently returns 503 on storage failure.

## Production verification

The developer confirmed the following separately from Vitest and the local browser runs.

| Check | Observed scope |
|---|---|
| Deployment | Vercel showed Ready for `d89eb7d` on the [production site](https://token-tuner-app.vercel.app/). |
| Workload entry | Verified AI intake and the monthly caching and easy-request routing controls. The developer captured screenshots of the assumptions. |
| Reports | Saved a report, opened the public report, checked sharing and verified the Open Graph preview. |
| Email | Confirmed actual inbox arrival at the address registered to the Resend account using `onboarding@resend.dev`. The testing sender restricts recipients. No custom domain is verified and delivery to arbitrary addresses has not been established. |

These observations cover the exercised production flows. They do not establish production failure handling, concurrent retries or scheduled alert delivery.

## 1. Manual Tests — Completed

The following tests were performed manually during development.

| Test Case                        | Expected Result                                                 | Actual Result                               | Status |
| -------------------------------- | --------------------------------------------------------------- | ------------------------------------------- | ------ |
| Add multiple workloads           | New workload rows should be added                               | Multiple workloads added successfully       | PASS   |
| Remove workload                  | Selected workload should be removed                             | Workload removed successfully               | PASS   |
| Input validation                 | Invalid or incomplete inputs should be identified               | Validation worked as expected               | PASS   |
| Local storage persistence        | Workload data should remain after page refresh                  | Data persisted after refresh                | PASS   |
| AI workload extraction           | Multiple workloads should be extracted from plain-English input | Extraction worked successfully              | PASS   |
| Inferred value identification    | Inferred values should be clearly marked                        | Inferred values were identified correctly   | PASS   |
| Unknown value handling           | Unknown model or quality values should remain blank             | Unknown values remained blank               | PASS   |
| Edit extracted values            | User should be able to edit extracted values                    | Manual editing worked successfully          | PASS   |
| Apply extracted workloads        | Edited values should transfer to the main form                  | Updated values transferred successfully     | PASS   |
| Manual fallback                  | Users should be able to add workloads manually                  | Manual workload entry and validation worked | PASS   |
| Empty AI description             | Empty input should be rejected                                  | Frontend displayed a validation message     | PASS   |
| Invalid JSON request             | API should return HTTP 400                                      | HTTP 400 returned                           | PASS   |
| Input exceeding 4,000 characters | API should reject oversized descriptions                        | HTTP 400 returned                           | PASS   |
| Production build                 | Application should compile successfully                         | `npm run build` completed successfully      | PASS   |

## 2. Automated tests

Run `npm test` for the Vitest suite. Run `npm run lint`, `npx next typegen`, `npx tsc --noEmit --incremental false` and `npm run build` before release.

- `src/lib/cost_engine.test.ts` checks exact costs, rates, prompt thresholds, quality, catalog mapping, input validation, shares and reconciliation.
- `src/lib/intake-schema.test.ts` checks structured response validation.
- `src/app/api/intake/route.test.ts` mocks the provider and covers structured success, malformed JSON, schema rejection, upstream failure, timeout and missing configuration.

## 3. Browser regression checklist

Use isolated browser storage and intercept the intake endpoint with synthetic responses. Browser checks are separate from Vitest.

- Use GPT-6.3 Astra with 10,000 monthly chat requests, 1,000 input and 500 output tokens, good-enough quality, 30% repeat, 20% batch. Expect $280 current, $63 optimized, $217 monthly and $2,604 annual savings. The 300-token prefix is too short and the tier-2 floor excludes Luna.
- Add DeepSeek V4 Pro with the same volume and token mix, 50% repeat, 20% batch. Expect $313 current, $96 optimized, $217 monthly savings and a separate $16.50 off-peak estimate without reported hits.
- Reload, recalculate, remove the second line and verify that 101% batch is rejected.
- At frontier quality with Astra, 250 input tokens, zero output, 100% batch and no other shares, check 49,999 / 50,000 / 1,000,000 / 1,000,001 requests. Limited savings messaging appears below $50 and Meterline only above $1,000.
- Exercise inferred fields and edits, manual fallback, large totals and multiple workloads at widths 320, 375, 768, 1024 and 1440.

## 4. External checks

Production rate limits and budget enforcement, cross-browser visual review and physical devices require separate verification.

## 5. Optimizer regressions

In src/lib/cost_engine.test.ts, the verified feasibility group checks the 300-token OpenAI case, four provider cache floors, cold misses, write premiums, explicit storage, unknown hits, tier-2 blocking, tier-1 split, Mistral ranking, optional batch monotonicity, disjoint allocation, Qwen output, combined context, below-floor pricing, signed totals, annual and commitment separation, unsafe values and promotion cutoff. Run npm test -- --reporter=verbose for each expanded parameter case.

To reproduce in the workload form or engine tests, start with 10,000 monthly requests, 10,000 input, zero output, chat, good enough, full repeated prefix and no routing. On Mistral Large 4, zero batch and confirmed 99% hits give $7.63 versus Small at $15. On Astra with 90% hits, both zero and full batch eligibility give Sol at $34. Clearing hit estimates gives $200 and $100 respectively.

Three additional engine tests cover aggregate annual cent overflow, Mistral replacement context, and refusing unknown cache floors on a different model.

Nine-field checks: route tests assert exact structured keys, reject a tenth field, and check IP denial, daily budget denial and malformed admission responses. Engine tests check uncredited pair and single-route comparisons and 20% list-only commitment. Historical browser checks counted nine core inputs/selects per row and nine AI draft controls, then verified legacy backup, editing, totals and thresholds.

## Six-item verification · 2026-12-20

Run npm test, node_modules/.bin/tsc.cmd --noEmit --incremental false, npm run lint and npm run build. The additional groups cover:

- src/lib/cost_engine.test.ts — distinct DeepSeek endpoints, insufficient cache traffic, fractional prefix boundary, applied routing share and batch monotonicity across the catalog.
- src/app/api/intake/route.test.ts — [Groq strict mode](https://console.groq.com/docs/structured-outputs), ambiguous reservations, missing storage, Redis errors, simultaneous last-slot attempts with mocked atomic admission, UTC rollover, stalled bodies, invalid envelopes and oversized input.
- src/app/api/price-drop/route.test.ts — validation, duplicate normalization, cross-site refusal, rate limits and storage failures. Redis responses are mocked. The tests do not execute Lua in Upstash.

### Safe staging verification (procedure only)

1. Use a separate non-evicting staging Redis database and dedicated capped Groq project. Configure using server-side secrets only. Verify the proxy replaces forwarded client IP headers. Avoid real customer descriptions and addresses. Use an isolated browser profile.
2. With inference blocked, use a disposable Redis namespace and the shared Lua in `src/lib/ai-admission.ts`. With 49,704 units already reserved run eight concurrent admissions from fresh rate keys against one budget key. Expect one 1 and seven -2 replies, final 49,932. Also check same-IP attempt 11 returns -1, expiry of both keys, and a new UTC date uses a new daily key. Do not alter production counters. [Redis EVAL semantics](https://redis.io/docs/latest/develop/programmability/eval-intro/) guarantee serialization, not rollback of runtime errors. The script checks before debiting and never refunds an uncertain provider attempt.
3. On a clean staging budget, make one authorized paid extraction with a synthetic nine-field example. Confirm editable review, correct model and labels, and a single 228-unit debit. Compare provider usage with the reservation without logging headers or request data. Revoke staging storage access and expect 503 with working manual entry. Do not run load tests against Groq.
4. On a low-savings result submit a controlled test address twice. Confirm a single private Redis entry for the normalized email and sorted selected IDs. The interface intentionally gives the same acknowledgement on duplicates. Confirm invalid input, rate limits and storage failure do not show success. Remove staging test data afterwards. No alerts are sent. Records persist in Redis until removed. Set operational access, retention and removal policies before public signup.
5. Run Lighthouse mobile against the deployed HTTPS URL in a clean profile. Record Performance, Accessibility and Best Practices against 85/90/90. Localhost scores cannot certify deployment. Verify keyboard order, visible focus and labels separately on generated results and signup.

## MVP 5 and 6 automated coverage

Run `npm test`, `npx next typegen`, `npx tsc --noEmit --incremental false`, `npm run lint` and `npm run build`. The earlier [CI run](https://github.com/Rajesh02092003/llm-cost-optimizer/actions/runs/50761485886) passed 189 tests. The intermediate suite at `41478a4` passed 195 tests in ten files before the 11 final regression cases. This includes 12 price-alert cases, 12 report flow cases and 19 CSV cases with synthetic data. Native provider-console CSV compatibility remains unverified.

- `src/app/api/leads/route.test.ts` exercises the real limiter and validation with mocked Redis commands, storage and email helpers. Cases include missing optional fields, request size, origin, malformed counters, IP and recipient boundaries, preflight signing failure, ambiguous RPC outcomes and retries.
- `src/lib/report-flow.test.ts` runs the route through the actual Supabase and Resend HTTP helpers. Fetch and Redis are intercepted. It checks the RPC payload, status update filters, idempotency key, sanitized failures, invalid JSON, concurrent status changes, lost email acknowledgements, late retries, public field filtering, token tampering, metadata and real Next.js PNG encoding. The PNG signature and 1200 × 630 dimensions are checked in memory.
- `src/lib/report-image.test.ts` separately inspects the rendered card text with a replacement ImageResponse, including branding, savings, privacy, headers and invalid/unavailable responses.

These tests do not execute PostgreSQL or Redis Lua, prove provider delivery, inspect the final browser HTML or exercise a social crawler.

## Manual release checklist (repeatable procedure, not a run record)

1. Use a disposable environment with isolated counters and an approved sender. Never clear active counters to run a test. Check the link copy button and the selectable URL fallback with clipboard permission denied.
2. On an isolated HTTPS deployment using disposable data, estimate one and multiple workloads. Confirm the form appears only after results and accepts email alone. Compare the stored nine fields, optional monthly assumptions and snapshot totals with the estimate. Confirm no UI row IDs, raw token, or lead details appear in results JSON.
3. Replay an identical submission concurrently with the same UUID. Verify one lead/report pair, one accepted send at most, one URL and no duplicate after retry. Change a field under the same key and expect 409. Check invalid inputs, over 50 rows, oversized and cross-origin requests.
4. Simulate Redis outage, recipient attempt four and IP attempt six using isolated test counters. Verify blocked requests produce no writes. Exercise database failure, restricted sender, timeout and accepted receipt with mocks. Confirm email failure retains a working link. Use only an approved recipient for a separately authorized real send.
5. Open the link signed out on mobile and desktop. Compare all model, volume and cost figures. Inspect HTML, metadata, API responses and PNG for contact details, database identifiers and hashes. Check canonical and Twitter URLs, no-referrer and no-store. Confirm altered and missing tokens show not found. Fetch the /og path directly and verify PNG dimensions 1200 by 630, savings and branding.
6. Confirm a remote crawler can reach the deployed page and image without cookies. Only submit synthetic links to external preview tools. Verify manual estimation, independent price-drop signup and AI budget fallback are unchanged.

## TokenTuner verification · 2026-12-21

The CSV suite covers both field layouts, quoted fields, aggregate rounding, missing counts, invalid sizes, unsupported models, malformed numbers, unsafe totals, duplicate headers and malformed quotation. Synthetic browser checks on the local production build loaded a CSV, applied the preview, completed the four missing fields and generated an estimate. No horizontal document overflow at 320, 375, 768, 1024 and 1440 CSS pixels for landing and results. The embedded slider updated in a local smoke check. No live forms submitted. Local screenshots are under docs/screenshots. Lighthouse on loopback measured performance 92, accessibility 100 and best practices 100 on the first production build.

### Final local pass

In headless Chrome the local production build showed zero horizontal page overflow at 320, 375, 768, 1024 and 1440 CSS pixels. The synthetic CSV estimate displayed $2,800 and $595 with 100% and 21.25% bar widths. Reload restored the request count. Changing to an eligible Groq pair revealed the comparison control. The widget responded to a slider change and its section had zero horizontal overflow at all five widths.

Spot-check tests use the real route, workload validation and recommendation with intercepted Redis and HTTP calls. They do not execute Lua, validate account entitlement or measure provider output quality. In an authorized staging environment, try a non-sensitive classification example on GPT-OSS 120B with cheapest that works. Confirm the recommendation is 20B, compare the labelled replies and verify both debits against an isolated budget. Never clear production counters to run this check.

### Monthly assumptions in the local production build

Chrome reproduced the $595 optimized example without extra assumptions. At 320, 375, 768, 1024 and 1440 px, expanded controls and results fit the viewport horizontally. A 30% batch share plus 80% easy traffic was rejected. After changing easy traffic to 20%, a reload restored that value and 90% cache hits. With 100,000 Astra classification requests (10,000 input, 500 output, 100% repeated prefix, cheapest acceptable tier), the selected plan credited $78.50 in cache savings. Routing alone saved $1,975 against list, excluded from the full switch. No AI or email request was sent.

### Production Lighthouse

On 2026-12-21 at 08:45 UTC, Lighthouse 13.9.1 audited the [production homepage](https://token-tuner-app.vercel.app/) in isolated headless Chrome 159. Each profile ran once using the CLI default mobile settings or the desktop preset.

| Profile | Performance | Accessibility | Best Practices | Largest contentful paint | Total blocking time | Layout shift |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Mobile | 97 | 100 | 100 | 1.1 s | 200 ms | 0 |
| Desktop | 100 | 100 | 100 | 0.3 s | 20 ms | 0 |

A separate [later homepage run](docs/FINAL_QA_REPORT.md#11-responsive-and-accessibility-checks) recorded 95/100/100 on mobile and 100/100/100 on desktop at 11:45 UTC that day. Neither run establishes a fresh score for the final bugfix deployment.

Both profiles exceeded the 85/90/90 targets. Lighthouse estimated 65 KiB of unused JavaScript on mobile and 53 KiB on desktop, plus 14 KiB of legacy JavaScript on each. It flagged render-blocking resources and request dependency chains on both profiles. Mobile maximum potential first input delay was 160 ms. These are lab observations for the initial page. Results, report delivery and keyboard navigation require separate checks.

The [recorded walkthrough](docs/tokentuner-demo.mp4) used synthetic manual input on the deployed site with non-GET requests blocked. For 100,000 chats averaging 1,000 input and 500 output tokens, 0% repeated prefix and 30% batchable traffic, the displayed estimate fell from $2,800 to $595 per month. The recording stops short of submitting contact details.

### Price alerts

The alert suite runs the real consent and worker handlers, deterministic cost engine, signing and Resend request construction. It simulates Redis operations, database reads and HTTP receipts. It cannot verify the Lua runtime, live relationships, mail delivery or scheduled execution.

Before enabling production, use an isolated authorized staging environment. Check subscription from a private email, rejection of a public link, repeated opt-in, an unchanged batch and a reviewed rate revision that changes savings. Run concurrent batches, simulate lost acknowledgement, verify one provider receipt, then unsubscribe and confirm the queue entry is gone. Check workflow failures surface without leaking tokens. Never reset production counters or modify saved report snapshots to test alerts.

### Automated inventory

Run all with `npm test` or one file with `npm test -- path/to/file.test.ts`. The headings and test descriptions below come from Vitest collection.

#### src/lib/cost_engine.test.ts

- Cost Engine rejects hidden or non-decimal inputTokens before estimating
- Cost Engine rejects hidden or non-decimal outputTokens before estimating
- Cost Engine rejects hidden or non-decimal monthlyRequests before estimating
- Cost Engine rejects hidden or non-decimal repeatedPrefixShare before estimating
- Cost Engine rejects hidden or non-decimal batchProcessingShare before estimating
- Cost Engine rejects hidden or non-decimal cacheHitShare before estimating
- Cost Engine rejects hidden or non-decimal easyRequestShare before estimating
- Cost Engine rejects hidden or non-decimal cacheHours before estimating
- Cost Engine allows missing draft counts only until estimation and accepts zero and decimal shares
- Cost Engine separates a monthly split from the winning full switch
- Cost Engine treats cleared assumptions as zero and rejects overlapping traffic
- Cost Engine calculates monthly cost
- Cost Engine selects a model meeting quality requirement
- Cost Engine calculates routing savings
- Cost Engine calculates committed capacity discount
- Google Gemini catalog preserves the current Flash version on a tie and prices 3.8 independently
- Google Gemini catalog prices all Pro tokens at the correct rate for 200000 prompt tokens
- Google Gemini catalog prices all Pro tokens at the correct rate for 200001 prompt tokens
- Google Gemini catalog keeps Carbon cache hits outside the batch allocation
- Google Gemini catalog prices Carbon at flat standard and batch rates while preserving Pro Preview
- Google Gemini catalog enforces the unified Carbon window and synchronous output cap
- Google Gemini catalog uses the Carbon implicit cache floor without charging explicit storage
- Google Gemini catalog keeps stable Flash and Flash-Lite prices separate from Carbon
- Groq batch eligibility prices Qwen at standard rates even with all requests delayable
- Groq batch eligibility retains the 50% batch discount for openai/gpt-oss-120b
- Groq batch eligibility retains the 50% batch discount for openai/gpt-oss-20b
- Optimization scenarios reconciles the audited workload without below-tier routing or short-prefix caching
- Optimization scenarios rejects invalid input { monthlyRequests: '0' }
- Optimization scenarios rejects invalid input { monthlyRequests: '1.2' }
- Optimization scenarios rejects invalid input { inputTokens: '' }
- Optimization scenarios rejects invalid input { outputTokens: '-1' }
- Optimization scenarios rejects invalid input { batchProcessingShare: '100', …(1) }
- Optimization scenarios rejects invalid input { repeatedPrefixShare: '101' }
- Optimization scenarios rejects invalid input { easyRequestShare: '-1' }
- Optimization scenarios rejects invalid input { provider: 'groq' }
- Optimization scenarios rejects invalid input { model: 'gpt-6-fake' }
- Optimization scenarios rejects invalid input { taskType: 'unknown' }
- Optimization scenarios rejects invalid input { qualityRequirement: 'unknown' }
- Optimization scenarios rejects unknown IDs even with a valid prefix
- Optimization scenarios keeps precision at one request and zero usage
- Optimization scenarios cache 0, batch 0, easy 0
- Optimization scenarios cache 100, batch 0, easy 0
- Optimization scenarios cache 100, batch 100, easy 0
- Optimization scenarios cache 100, batch 0, easy 100
- Optimization scenarios cache 100, batch 50, easy 50
- Optimization scenarios retains cache potential when batch and routing cannot help
- Optimization scenarios excludes missing or unfavorable prices
- Optimization scenarios keeps DeepSeek off-peak separate with cache hit and miss rates
- Optimization scenarios honors frontier restrictions for code-generation
- Optimization scenarios honors frontier restrictions for agentic
- Optimization scenarios honors frontier restrictions for chat
- Optimization scenarios warns below the floor and ranks only eligible alternatives
- Optimization scenarios finds cheaper higher-tier Groq and compares all eligible prices
- Optimization scenarios prices claude-haiku-5-5 by prompt length
- Optimization scenarios prices gemini-3.1-pro-preview by prompt length
- Optimization scenarios prices gpt-6.3-astra by prompt length
- Optimization scenarios reconciles all catalog entries and maps all providers
- migrates the deprecated Flash alias and prices standard, batch and cache traffic
- uses documented Mistral batch rates without assuming cache support
- Verified feasibility and cost comparisons rejects cache credit on the 300-token OpenAI example even with expected hits
- Verified feasibility and cost comparisons checks the conservative prefix floor for gpt-6.2-sol
- Verified feasibility and cost comparisons checks the conservative prefix floor for claude-sonnet-5-5
- Verified feasibility and cost comparisons checks the conservative prefix floor for gemini-3.6-flash
- Verified feasibility and cost comparisons checks the conservative prefix floor for openai/gpt-oss-120b
- Verified feasibility and cost comparisons charges only incremental write premiums on misses
- Verified feasibility and cost comparisons deducts explicit Gemini storage and declines uneconomic storage
- Verified feasibility and cost comparisons uses no hits without evidence even for a long prefix
- Verified feasibility and cost comparisons blocks all tier-one routes for a tier-two chat workload
- Verified feasibility and cost comparisons prices a permitted split on the original model for tier-one classification
- Verified feasibility and cost comparisons compares Mistral configurations before recommending the cheapest
- Verified feasibility and cost comparisons never forces batch over better caching, including at 100%
- Verified feasibility and cost comparisons reserves cold writes and never credits the same batch or routed tokens twice
- Verified feasibility and cost comparisons filters Qwen for 50k output and rejects an over-limit current model
- Verified feasibility and cost comparisons enforces combined context even with valid output size
- Verified feasibility and cost comparisons uses the recommended model to price a below-floor workload
- Verified feasibility and cost comparisons reconciles combined annual savings without commitment or off-peak credits
- Verified feasibility and cost comparisons reports a required cost increase rather than zero savings
- Verified feasibility and cost comparisons rejects { monthlyRequests: '9007199254740991' }
- Verified feasibility and cost comparisons rejects { monthlyRequests: '9007199254740992' }
- Verified feasibility and cost comparisons rejects { cacheHitShare: '101' }
- Verified feasibility and cost comparisons rejects { cacheHours: '-1' }
- Verified feasibility and cost comparisons rejects { outputTokens: ' ' }
- Verified feasibility and cost comparisons ends the dated promotion at the published boundary
- rejects annual cent overflow even when monthly token count is safe
- filters context-limited Mistral replacements
- never infers Mistral hits on an alternative without same-model evidence
- keeps an illustrative cache pair separate from the nine-field forecast
- illustrates one eligible classification route without assuming traffic
- keeps only independently priced DeepSeek endpoints
- does not illustrate a cache pair with fewer than two remaining requests
- preserves whole prefix tokens at a floating-point boundary
- does not treat a requested routing share as actual below-floor traffic
- keeps optional batch monotone and paths disjoint across the catalog

#### src/lib/intake-schema.test.ts

- intakeResponseSchema accepts a valid LLM response
- intakeResponseSchema rejects an invalid LLM response

#### src/lib/report-flow.test.ts

- serializes one atomic RPC, emails the resulting URL and patches only its report
- sanitizes a database HTTP 409 and stops before email
- sanitizes a database HTTP 503 and stops before email
- recovers from an unreadable successful RPC response and respects a concurrent sent update
- reuses identical email content and provider key after a lost status update
- does not replay a pending send outside the safe retry window
- does not claim acceptance on a Resend 403 without a valid receipt
- does not claim acceptance on a Resend 429 without a valid receipt
- does not claim acceptance on a Resend 500 without a valid receipt
- does not claim acceptance on a Resend 200 without a valid receipt
- fails closed on recipient Redis outage and preserves a save on a mail claim outage
- validates the signed link, filters nested identity fields and renders a real 1200x630 PNG

#### src/lib/report-image.test.ts

- returns an empty 404 for invalid links and 503 for storage outages
- renders only branded savings text, with no contact details or shared cache

#### src/lib/usage-csv.test.ts

- maps selected headers, aggregates requests and drops unrelated columns
- requires explicit volume for a mapped OpenAI file without a request column
- rejects reused, missing, partial-cache and wrong-provider mappings
- aggregates one month before rounding and discards quoted private columns
- counts Anthropic cache reads and both writes exactly once and requires supplied volume
- rejects malformed usage missing,1,2,3
- rejects malformed usage gpt-6.3-astra,1,,2
- rejects malformed usage gpt-6.3-astra,-1,2,3
- rejects malformed usage gpt-6.3-astra,1,2,0
- rejects malformed usage gpt-6.3-astra,1,2
- rejects malformed usage gpt-6.3-astra,=1,2,3
- rejects malformed usage gpt-6.3-astra,9007199254740992,0,1
- rejects malformed usage "broken
- rejects malformed usage claude-sonnet-5-5,1,2,3
- rejects cost-only exports, duplicate headers, wrong files and oversized files

- reads labelled OpenAI usage without adding cached subsets twice
- sums Anthropic aggregate writes, reads and uncached tokens with request volume
- requires explicit volume for total-only Anthropic rows
- rejects conflicting providers, duplicate count aliases and ambiguous cache writes

#### src/app/api/spot-check/route.test.ts

- reserves each Groq model before sending the same bounded prompt
- blocks invalid prompts, oversized streams, foreign origins and unchanged recommendations before admission
- stops after the first answer if the second reservation exceeds budget
- fails closed on rate refusal and admission failure
- never forwards provider errors or mislabelled results

#### src/app/api/intake/route.test.ts

- refuses an untrusted forwarded address before any debit
- bounds the entire streamed body before AI admission
- forwards the description and preserves inferred fields in a structured result
- rejects malformed output {
- rejects malformed output {"workloads":[{}]}
- handles an upstream error without returning its body
- reports a timeout after 20 seconds
- returns unavailable without calling the provider when unconfigured
- blocks calls on limit response -1
- blocks calls on limit response -2
- blocks calls on limit response null
- rejects a tenth workload field
- uses the documented Groq strict schema with bounded completion
- denies ambiguous reservation true
- denies ambiguous reservation "1"
- denies ambiguous reservation -3
- denies ambiguous reservation {}
- denies ambiguous reservation undefined
- fails closed on Redis outage without exposing internal errors
- rejects missing Redis configuration
- allows only one concurrent caller through the final daily slot with atomic Redis mocked
- changes UTC keys and rejects a reservation that straddles midnight
- times out a stalled body after headers arrive
- rejects malformed provider envelope not JSON
- rejects malformed provider envelope null
- rejects malformed provider envelope {}
- rejects oversized input before admission

#### src/app/api/price-drop/route.test.ts

- rejects oversized signup bodies without a length header
- deduplicates normalized email and sorted stack without leaking membership
- validates the signup payload
- validates the signup payload
- validates the signup payload
- validates the signup payload
- rejects cross-site form attempts
- does not confirm unconfigured or failed storage
- enforces signup rate limits

#### src/app/api/leads/route.test.ts

- rejects hexadecimal AI edits before report creation
- returns private HTTP 404 before streaming malformed, missing or unavailable reports
- recomputes and saves monthly assumptions and rejects impossible shares
- reports invalid signing configuration before consuming quota or starting a save
- reuses the exact RPC payload after timeout
- reuses the exact RPC payload after missing receipt
- reuses the exact RPC payload after malformed receipt
- accepts email alone with workloads but rejects bad contact fields and UI IDs
- rejects forged totals, foreign origins, invalid models and oversized bodies before storage
- fails closed on Redis faults and recipient limits
- saves a first localhost submission without optional fields or proxy headers
- admits the fifth network and third email attempts but blocks a sixth even for a new email
- separates trusted IP buckets and rejects missing production IPs before Redis
- maps invalid Lua count null to 503
- maps invalid Lua count false to 503
- maps invalid Lua count 0 to 503
- maps invalid Lua count -1 to 503
- maps invalid Lua count invalid to 503
- maps invalid Lua count 1e1 to 503
- maps invalid Lua count 1.5 to 503
- submits a server snapshot once per RPC and skips email on a sent retry
- does not send after a persistence error or leak diagnostics
- keeps the link after sender rejection and records failed without replacing sent
- preserves pending on timeout and suppresses a concurrent send
- validates the signature even on a database match and strips private fields from public data

#### src/lib/price-alerts.test.ts

- puts the management capability only in the private report email without opting in
- rejects other origins, tampering, public report tokens and changed recipients
- requires worker authorization and explicit enablement
- retains consent baseline, recomputes price impact and suppresses duplicate delivery
- suppresses unchanged savings and non-price differences
- leaves report mail and the queue free of subscriptions when disabled
- returns safe errors on storage failure or an invalid saved workload
- bounds one worker invocation to ten claimed jobs
- retries a lost receipt with identical payload and provider key
- quarantines an ambiguous notification outside the safe retry window
- allows revocation while disabled and blocks replay of earlier consent
- fails closed on recipient reassignment and suppresses revoked in-flight work
