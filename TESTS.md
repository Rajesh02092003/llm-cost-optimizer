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

## 2. Automated Tests — Pending

The following automated tests will be implemented:

- Cost engine calculations and pricing accuracy.
- Downgrade savings calculations.
- Caching savings calculations.
- Batch processing savings calculations.
- Routing savings calculations.
- Prevention of double-counting savings.
- LLM intake response schema validation.
- Invalid LLM response rejection.

**Target:** At least 8 automated tests, including at least 5 cost engine tests and 2 LLM output validation tests, as required by the assignment.

## 3. Future Testing

- Groq API failure handling.
- Invalid structured LLM output handling.
- Production rate limiting.
- Daily LLM budget enforcement.
- Lead capture and email delivery.
- Shareable results and privacy checks.
- Mobile responsiveness and Lighthouse performance.

## Automated Tests

Testing framework: Vitest

Run tests using:

```bash
npm run test
```

### LLM Output Validation Tests

| Test                            | File                            | Result |
| ------------------------------- | ------------------------------- | ------ |
| Accepts a valid LLM response    | `src/lib/intake-schema.test.ts` | PASS   |
| Rejects an invalid LLM response | `src/lib/intake-schema.test.ts` | PASS   |

**Current automated test results:** 2 passed.

**Pending:** Cost engine automated tests will be added during MVP 3, including at least 5 cost calculation tests and a no-double-counting test.
