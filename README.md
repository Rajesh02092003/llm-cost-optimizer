# TokenTuner

**Optimize your LLM spend. Keep the intelligence.**

TokenTuner helps engineers and founders compare recurring text workloads across six LLM providers. Set a quality requirement and see estimated savings before entering an email. Meterline is the fictional capacity and routing business in the Credex assignment.

[Repository](https://github.com/Rajesh02092003/llm-cost-optimizer) · [Open TokenTuner](https://token-tuner-app.vercel.app/) · [Watch the captioned demo (54 seconds, MP4)](docs/tokentuner-demo.mp4) · [Production Lighthouse results](TESTS.md#production-lighthouse)

## Release verification

The developer confirmed Vercel marked [d89eb7d](https://github.com/Rajesh02092003/llm-cost-optimizer/commit/d89eb7d505d21aad6f5bec348c99502834c531ea) Ready. The release passed 206 automated tests, lint, TypeScript and a local production build. See [production checks](TESTS.md#production-verification) and the [QA report](docs/FINAL_QA_REPORT.md) for the scope of verification.

## Estimate limitations

The catalog covers six providers with 19 selected models. DeepSeek has two distinct priced endpoints. Our Google catalog lists Gemini 4 Carbon as the flagship reasoning model and Gemini 3.8 Flash as the flagship Flash option. Gemini 3.6 Flash remains available for compatibility. See [model coverage](MODEL_TIERS.md). Qwen is priced at [standard Groq rates](PRICING_SOURCES.md) without a batch discount. The nine required fields are enough for a baseline. Expand **Monthly caching and routing assumptions** to test a prefix hit rate, eligible easy traffic and, for Gemini, storage hours. Blank assumptions count as zero. AI and CSV import never infer these values.

Example: if 30% can wait and an additional 20% are routine requests validated on a smaller model, enter 30% batch and 20% easy. Routing alone keeps 80% on the original model. Compare that scenario with a full model switch. Only the winning allocation contributes to the headline. Cache hits apply to the remaining traffic, subject to eligibility, cold writes and storage costs.

## Local screenshots

Synthetic data, captured in a local production build. No real lead or invoice is shown.

![TokenTuner home](docs/screenshots/home.png)
![Review a CSV import](docs/screenshots/import.png)
![Cost comparison](docs/screenshots/results.png)
![Mobile results](docs/screenshots/mobile.png)

## Quick start

Use Node.js 24 and npm. From the repository root run `npm ci`, then `npm run dev` and open [localhost](http://localhost:3000). Manual estimates and CSV preview need no credentials. For the server features create a private `.env.local` if absent. Never overwrite existing secrets. Restart after configuration changes.

Server variables: GROQ_API_KEY, UPSTASH_REDIS_REST_URL, UPSTASH_REDIS_REST_TOKEN, SUPABASE_URL, SUPABASE_SECRET_KEY, APP_BASE_URL, REPORT_SIGNING_SECRET, RESEND_API_KEY, EMAIL_FROM.

Optional public build setting: NEXT_PUBLIC_METERLINE_BOOKING_URL. Supply only an approved public HTTPS scheduling page without private parameters. If absent, high savers still see the Meterline capacity comparison. There is no invented booking service.

## Server setup

1. Use the names in `.env.example` in local and deployment secrets. Keep credentials server-side and never commit local values. Set Supabase and Upstash credentials, the Groq key, RESEND_API_KEY and EMAIL_FROM. A Resend testing sender restricts recipients. Verify a sending domain before general use.
2. Set APP_BASE_URL to the exact HTTPS site origin without credentials, a path, query or fragment. Local development also accepts http://localhost:3000. Local links cannot be opened by external recipients or crawlers.
3. Generate REPORT_SIGNING_SECRET from at least 32 random bytes encoded as hex. Keep it stable across instances and deployments. Changing it invalidates existing links. Do not use the database or provider keys.
4. For a new database follow the [fresh Supabase setup](ARCHITECTURE.md#fresh-supabase-setup). Confirm the existing tables, RLS and privileged save_lead_and_report RPC are installed. Do not rerun the deployed migration. The backend needs read/insert access and report email status update access. Keep anonymous access disabled.
5. Route traffic through a trusted proxy that overwrites the IP header. Serve /reports/* publicly without login or preview protection. Redact report paths, query strings and contact bodies in infrastructure logs.

## Saving and sharing a report

Select **Validate and Estimate Cost**, review the estimate, then enter an email at the end of the results. Company, role and spend band are optional. Once saved, use **Copy link** or open the report. If clipboard access is denied, select the displayed URL. The link remains available on the form even when email cannot be confirmed. Provider acceptance does not guarantee inbox delivery.

**Email verification.** The developer confirmed inbox arrival at the address registered to the Resend account using the `onboarding@resend.dev` testing sender. No custom sending domain is verified. Delivery to arbitrary recipients remains unverified and is restricted with this sender.

Keep the same form open and retry unchanged details after an uncertain save. Reloading starts a new submission. A network limit applies across email addresses, including all direct localhost attempts. Restarting Next.js does not reset Redis. Wait for the one-hour window to expire.

The automated report tests use local data and intercepted service calls. They exercise the HTTP adapters and generate an actual PNG without contacting providers. See [ARCHITECTURE.md](ARCHITECTURE.md) for limits and [TESTS.md](TESTS.md) for offline and manual release checks.

## Usage import

Choose **Import CSV**. Use one month of text-only usage, with one provider per file, grouped by model. The browser accepts UTF-8 comma-separated .csv files up to 1 MiB, 100 columns and 10,000 data records. Review the totals and apply before editing. Extra columns are ignored. The browser retains only applied form fields. No raw CSV is sent to AI or stored by the app.

- [OpenAI usage fields](https://developers.openai.com/cookbook/examples/completions_usage_api) — model, input_tokens, output_tokens, num_model_requests. Input already includes cached tokens.
- [Anthropic Messages usage fields](https://platform.claude.com/docs/en/api/admin/usage_report/retrieve_messages) — model, uncached_input_tokens, cache_read_input_tokens, cache_creation.ephemeral_5m_input_tokens, cache_creation.ephemeral_1h_input_tokens, output_tokens. Flatten the nested cache_creation fields using these dotted headings. Enter each model's actual request count separately.

For different headings, select **Choose columns manually** before opening the file. Choose the correct provider and match distinct columns for model ID, total input including cache reads and writes, and total output. Map a request count column or provide actual counts per model in the preview. If you have separate cache columns instead of total input, use the automatic Anthropic layout above. Manual mapping cannot verify the units of a custom column.

The automatic layouts use documented usage fields. Native console exports have not been verified. Cost-only files, unsupported catalog IDs and missing totals are rejected. Rows sum by model before averaging and rounding to whole tokens. Date columns are ignored. Filter dates and remove duplicates before import. Complete task, quality and both percentages yourself. Separate distinct tasks manually if the same model serves several. Cache totals are not a prefix eligibility estimate.

Automatic import also recognizes space-separated headings, prompt_tokens / completion_tokens, requests, request_count, n_requests and num_requests. For Anthropic, cache_creation_input_tokens may replace both write columns. For a combined Claude input column use total_input_tokens. Do not mix aggregate and split cache writes. Supply missing request counts per model.

## Optional live sample

Select Groq GPT-OSS 120B, classification and cheapest that works. When 20B is recommended, expand **Compare live answers** and submit a non-sensitive example. This requires Groq access to both models, a matching APP_BASE_URL, trusted client IP and the same persistent Redis as intake. Each inference reserves separately against the shared $5 UTC daily budget. Four inference attempts per IP per hour allow at most two full pairs. A failed comparison leaves the estimate intact. No other providers are called. See [the admission policy](ARCHITECTURE.md).

## Optional price alerts (off by default)

The low-savings signup records interest only. It never authorizes a report rerun. Once configured, a **new saved-report email** includes a separate private management link. Open it and explicitly subscribe to establish a baseline. Keep the email private and share only the report link. Unsubscribe from the same page even if sending is disabled. Revocation is permanent for that report.

1. Confirm the existing Supabase reports-to-leads relation, stable report signing key, durable non-evicting Upstash storage and verified Resend sender. Disable email link tracking for private links. Check service quotas, retention and consent wording before launch.
2. Provision a separate random 32-byte hex secret as `CRON_SECRET` in server settings and as a GitHub Actions secret of the same name. Keep it out of the browser. Set the repository variable `ALERT_ORIGIN` to the trusted HTTPS origin without a trailing slash, matching APP_BASE_URL.
3. After approval, deploy with server `PRICE_ALERTS_ENABLED=true`. Enable Actions on the default branch and set the repository variable `PRICE_ALERTS_ENABLED=true` too. Run **Reviewed price alerts** manually in staging first. Never enable it in an untrusted fork. Keep the signing key stable and avoid toggling mail content during a pending report retry.
4. [GitHub scheduled workflows](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#schedule) run on the default branch. The job requests one batch every four hours. Monitor failed, delayed or skipped runs. Public repository schedules can be disabled after 60 days of inactivity. Check Actions availability and quotas before enabling.
5. Review official prices, record source and date in PRICING_SOURCES.md, update the catalog and alert edition together, test and deploy. The worker detects deployed rate changes and time-based rates. It does not discover provider announcements. See [worker limits and recovery](ARCHITECTURE.md).

## Embed and launch

Place this script within the article body after checking the deployed widget URL.

```html
<script defer src="https://token-tuner-app.vercel.app/widget.js"></script>
```

Allow the script origin and embedded styles in the publisher’s security policy. Test the slider and outbound link in staging. The isolated widget multiplies a reader-selected spend by a hypothetical reduction. It never reads the page's forms, calls providers or sends data. Check the publisher's script and inline style policy before installing. [Launch draft](LAUNCH_POST.md) is unpublished.

## Decisions

1. **Local calculation.** Manual results survive service outages. Tables ship to the browser and need a release to refresh.
2. **Reviewed AI intake.** Editable fields add a step but prevent guesses from silently driving estimates. The LLM never sets prices.
3. **Same-provider comparisons.** Keeping existing integration boundaries reduces migration assumptions and may miss a cheaper vendor.
4. **One atomic save.** PostgreSQL owns the lead/report transaction. This adds a database function but avoids an orphan on partial failure.
5. **Shareable snapshots.** Bearer links make sharing possible without login. Financial volumes are visible to link holders, so the form warns users and public rendering filters contact fields.

## Vercel release runbook

1. Run `npm test`, `npx next typegen`, `npx tsc --noEmit --incremental false`, `npm run lint` and `npm run build`. Confirm the main-branch CI check after an authorized push.
2. After approval import the repository as Next.js at the root, select Node 24, use npm ci and the default Next build and output. Use Node functions for crypto, Redis, Supabase and OG. Allow enough function time for the 20-second inference timeout plus admission and for the sequential save and mail operations.
3. Configure the server names above in the intended environment. Use a dedicated Groq credential and shared durable, non-evicting Redis. Keep preview credentials isolated. Configure the canonical production origin before building. Only the optional scheduling URL is public.
4. Verify sender authentication, database RPC privileges and trusted Vercel IP forwarding. Keep admin credentials out of browser bundles. Allow external access to the estimator, widget, report and image routes without authentication.
5. After each deployment follow [TESTS.md](TESTS.md) using synthetic data. Check public link previews, failure recovery, price sources and real mobile Lighthouse thresholds of 85 performance, 90 accessibility and 90 best practices.
