# Test Documentation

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

Run `npm test` for the Vitest suite. Run `npm run lint`, `npx tsc --noEmit` and `npm run build` before release.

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

Live provider extraction, production rate limits and budget enforcement, cross-browser visual review and physical devices require separate verification.

## 5. Optimizer regressions

In src/lib/cost_engine.test.ts, the verified feasibility group checks the 300-token OpenAI case, four provider cache floors, cold misses, write premiums, explicit storage, unknown hits, tier-2 blocking, tier-1 split, Mistral ranking, optional batch monotonicity, disjoint allocation, Qwen output, combined context, below-floor pricing, signed totals, annual and commitment separation, unsafe values and promotion cutoff. Run npm test -- --reporter=verbose for each expanded parameter case.

For internal engine tests only, reproduce with 10,000 monthly requests, 10,000 input, zero output, chat, good enough, full repeated prefix and no routing. On Mistral Large 4, zero batch and confirmed 99% hits give $7.63 versus Small at $15. On Astra with 90% hits, both zero and full batch eligibility give Sol at $34. Clearing hit estimates gives $200 and $100 respectively.

The final three engine tests cover aggregate annual cent overflow, Mistral replacement context, and refusing unknown cache floors on a different model.

Nine-field checks: route tests assert exact structured keys, reject a tenth field, and check IP denial, daily budget denial and malformed admission responses. Engine tests check uncredited pair and single-route comparisons and 20% list-only commitment. Browser checks count nine inputs/selects per row and nine AI draft controls, then verify legacy backup, editing, totals and thresholds.

## Six-item verification · 2026-12-20

Run npm test, node_modules/.bin/tsc.cmd --noEmit --incremental false, npm run lint and npm run build. The additional groups cover:

- src/lib/cost_engine.test.ts — distinct DeepSeek endpoints, insufficient cache traffic, fractional prefix boundary, applied routing share and batch monotonicity across the catalog.
- src/app/api/intake/route.test.ts — [Groq strict mode](https://console.groq.com/docs/structured-outputs), ambiguous reservations, missing storage, Redis errors, simultaneous last-slot attempts with mocked atomic admission, UTC rollover, stalled bodies, invalid envelopes and oversized input.
- src/app/api/price-drop/route.test.ts — validation, duplicate normalization, cross-site refusal, rate limits and storage failures. Redis responses are mocked. The tests do not execute Lua in Upstash.

### Safe staging verification

1. Use a separate non-evicting staging Redis database and dedicated capped Groq project. Configure using server-side secrets only. Verify the proxy replaces forwarded client IP headers. Avoid real customer descriptions and addresses. Use an isolated browser profile.
2. With inference blocked, use a disposable Redis namespace and the exact Lua in the intake route. With 49,704 units already reserved run eight concurrent admissions from fresh rate keys against one budget key. Expect one 1 and seven -2 replies, final 49,932. Also check same-IP attempt 11 returns -1, expiry of both keys, and a new UTC date uses a new daily key. Do not alter production counters. [Redis EVAL semantics](https://redis.io/docs/latest/develop/programmability/eval-intro/) guarantee serialization, not rollback of runtime errors. The script checks before debiting and never refunds an uncertain provider attempt.
3. On a clean staging budget, make one authorized paid extraction with a synthetic nine-field example. Confirm editable review, correct model and labels, and a single 228-unit debit. Compare provider usage with the reservation without logging headers or request data. Revoke staging storage access and expect 503 with working manual entry. Do not run load tests against Groq.
4. On a low-savings result submit a controlled test address twice. Confirm a single private Redis entry for the normalized email and sorted selected IDs. The interface intentionally gives the same acknowledgement on duplicates. Confirm invalid input, rate limits and storage failure do not show success. Remove staging test data afterwards. No alerts are sent. Records persist in Redis until removed. Set operational access, retention and removal policies before public signup.
5. Run Lighthouse mobile against the deployed HTTPS URL in a clean profile. Record Performance, Accessibility and Best Practices against 85/90/90. Localhost scores cannot certify deployment. Verify keyboard order, visible focus and labels separately on generated results and signup.
