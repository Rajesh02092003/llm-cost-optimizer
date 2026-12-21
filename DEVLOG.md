# TokenTuner development notes

Selected decisions by commit date. [BUILD_LOG.md](BUILD_LOG.md) records daily progress and hours. [RETRO.md](RETRO.md) describes Codex assistance with development and testing.

## December 15–17, 2026 — Workload intake

The Next.js project (`24a4ec5`) grew from a provider and model form into a multi-workload editor. Groq could suggest field values, but users could review and edit inferred details before applying them (`afc65db`). The first two Vitest cases checked valid and invalid structured responses (`babee2f`).

## December 19–20, 2026 — Estimates and persistence

The initial cost engine (`b49f094`, `d507414`) separated pricing from AI extraction. Local calculation kept manual estimates available during service outages. The optimization review checked for overlapping savings. For saved reports, a PostgreSQL function paired lead and report creation in one transaction to prevent partial saves (`cfe9e3c`).

## December 21, 2026 — Release checks

CI began generating Next.js route types before TypeScript checks (`2dad166`). The results flow exposed optional workload assumptions (`41478a4`). [Final QA](docs/FINAL_QA_REPORT.md) found that hexadecimal input could produce an estimate and that invalid shared links displayed a missing page with HTTP 200. Decimal validation and HTTP 404 handling followed in `d89eb7d`, with 11 regression cases bringing the local suite to 206 passing tests.
