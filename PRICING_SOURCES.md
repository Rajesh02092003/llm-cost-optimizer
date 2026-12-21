# API Pricing Sources

**Project:** TokenTuner by Meterline
**Original catalog review:** December 20, 2026
**Currency:** USD  
**Pricing unit:** USD per 1 million tokens (USD/MTok)

## 1. Purpose

This document records the API pricing references used by TokenTuner.

The cost engine uses provider API token prices to estimate monthly workload costs and compare optimization strategies.

This document distinguishes:

- Standard input token pricing
- Standard output token pricing
- Cached input pricing
- Cache write or cache storage pricing, where documented
- Batch processing discounts, where documented
- Provider-specific pricing conditions

Subscription prices are not used as API token prices.

## 2. Pricing Methodology

1. Prices are recorded in USD per 1 million tokens.
2. Standard input and output prices are the baseline for cost calculations.
3. Cached input pricing applies only to eligible cached tokens and supported models.
4. Cache write or cache storage charges are treated separately from cache reads.
5. Batch discounts are applied only when the provider documents the discount and the workload is eligible.
6. Cache and Batch discounts must not be stacked unless the provider explicitly allows it.
7. Provider-specific context thresholds and peak/off-peak rates must be respected.
8. Missing or unverified prices are marked as `Not documented`; they are not estimated.
9. Pricing is subject to change. Official provider pricing pages must be checked before submission and production use.

### Nine-field application policy

Repeated prefix and batch share are required. Estimated cache hits, Gemini storage hours and the validated easy-request split are optional and default to zero. With blank assumptions a separate per-pair illustration prices one cold write and one identical hit at standard rates with no paid storage, only for eligible prefixes with a known or conservative floor. The routing comparison prices one qualifying request before a model switch. Neither is a claim about monthly traffic.

### Engine assumptions and source checks (December 20, 2026)

1. Use average input tokens per request for price thresholds. Multiply per-request input and output by monthly volume. Apply each USD/MTok rate once and round only for display.
2. Estimate standard uncached spend, then evaluate all same-provider models that meet the task and user quality floors and known token limits. Rank them by optimized monthly cost and display up to three options. A required quality upgrade can increase cost. No global optimum across providers is claimed.
3. Batch and easy shares are disjoint upper bounds, with equal average token sizes across paths. Only a split from the original to an eligible tier-1 model is tested. A full switch may dominate a split. The task and preference floor applies to every path.
4. Evaluate ordinary, batch, routing and cache paths without stacking. Test the corners of the permitted batch/routing rectangle plus intersections with the one-cold-write boundary. Savings within each region are linear for a uniform request mix. Compare with caching disabled to avoid uneconomic writes or storage. Attribute signed standard model change first, then batch and routing against that base, then remaining cache reads net of expenses. This deliberately excludes combined discounts even where supported.
5. Repeated prefix = floor(average input × repeated fraction). Separate hit estimate defaults to zero. Assume at least one cold miss per cache path. Charge short-lived write premiums on every prefix miss where documented, since standard input is already counted. No prewarmed-cache assumption. Multiple cold prefixes, expiry, varying hit rates and mixed request sizes can change real bills. Split workloads across pricing thresholds for better estimates.
6. DeepSeek baseline assumes peak cache misses. Off-peak prices the selected base without routing under the same hit assumption. Meterline is fictional. The separate scenario shows 20% off the recommended list alone. Neither enters headline savings.
7. Monthly savings are signed current minus optimized. Annual savings are 12 times the current run rate, not a forecast of future prices. Reject unsafe monthly token counts and totals exceeding safe cent precision. The form cannot establish compliance of every individual request.

### Price and limit source register

The original register dates to **2026-12-20**. The **2026-12-21** checks apply only to the provider details identified in the dated notes. They do not establish a full catalog recheck. All text rates are USD per million tokens. Limits reported with K/M suffixes use conservative decimal conversions. Unknown limits do not imply unlimited capacity. Model-specific links in MODEL_TIERS.md supplement these sources.

- OpenAI [standard, long and batch](https://developers.openai.com/api/docs/pricing) and [cache](https://developers.openai.com/api/docs/guides/prompt-caching). All three require 1,024 visible prefix tokens. Use 30-minute writes. All three list 1,050,000 context and 128,000 output. Astra and Sol also list 922,000 input.
- Anthropic [rates](https://platform.claude.com/docs/en/about-claude/pricing), [prefix table](https://platform.claude.com/docs/en/build-with-claude/prompt-caching), [model IDs and limits](https://platform.claude.com/docs/en/models/overview). All three list 512 minimum tokens, 1M context and 128K output. Use the five-minute write column. Longer TTLs are outside this estimate.
- Google [text and storage rates](https://aistudio.google.com/docs/pricing) and [caching](https://aistudio.google.com/docs/caching). The four selected Gemini 3 endpoints have separate input and output caps of 1,048,576 and 65,536. Carbon has a combined window instead. See section 5. The optional Gemini storage field defaults to zero hours for implicit caching. Carbon never receives an explicit storage charge. Storage = prefix tokens × hours × rate / 1M for explicit caching only. Flash rates change at 2027-01-01 UTC as a project date convention.
- Mistral [rates](https://docs.mistral.ai/inference/pricing) and [batch](https://docs.mistral.ai/inference/batch-processing). Context 1M Large and 256K Small/Ministral. Separate maximum outputs and a numeric cache floor were not verified. Credit Large only with user-confirmed same-model hits. Batch input/output respectively 0.35/1.05, 0.075/0.30 and 0.05/0.05.
- DeepSeek [rates and limits](https://api-docs.deepseek.com/quick_start/pricing/) and [cache persistence](https://api-docs.deepseek.com/guides/kv_cache/). Both list 1M context and 384K output. Best-effort whole persisted prefix matches only. No verified fixed floor. Credit user-confirmed hits only on the same model.
- Groq [models](https://console.groq.com/docs/models), [cache](https://console.groq.com/docs/prompt-caching), [batch](https://console.groq.com/docs/batch). Context 131,072. Output 65,536 for GPT-OSS and 16,384 for Qwen. Use the upper end of the documented 128–1,024 minimum range for GPT-OSS because the exact floor was not established. No Qwen cache credit. Applying the documented 50% batch discount to eligible GPT-OSS 120B and 20B gives input/output rates of 0.165/0.355 and 0.085/0.18 respectively.

**Qwen batch eligibility · checked 2026-12-21.** The [Groq Batch chat support table](https://console.groq.com/docs/batch) lists both GPT-OSS models but omits `qwen/qwen3.8-27b`. TokenTuner therefore applies no batch discount to Qwen, even when all requests can wait. Its [standard input and output prices](https://console.groq.com/docs/model/qwen/qwen3.8-27b) remain $0.80 and $4.00 per million tokens respectively. A comparison may still show batch savings for an eligible GPT-OSS alternative.

## 3. OpenAI

**Official pricing source:**  
https://developers.openai.com/api/docs/pricing

**Model documentation:**  
https://developers.openai.com/api/docs/models

### 3.1 Standard API Pricing

| Model         | API Model ID    | Input ($/MTok) | Output ($/MTok) |
| ------------- | --------------- | -------------: | --------------: |
| GPT-6.3 Astra | `gpt-6.3-astra` |          $8.00 |          $40.00 |
| GPT-6.2 Sol   | `gpt-6.2-sol`   |          $2.00 |          $10.00 |
| GPT-6 Luna    | `gpt-6-luna`    |          $0.10 |           $0.50 |

### 3.2 Prompt Caching

| Model         | Cached Input ($/MTok) | 30-minute Cache Write ($/MTok) | 12-hour Cache Write ($/MTok) |
| ------------- | --------------------: | -----------------------------: | ---------------------------: |
| GPT-6.3 Astra |                 $0.40 |                         $10.00 |                       $20.00 |
| GPT-6.2 Sol   |                 $0.10 |                          $2.50 |                        $5.00 |
| GPT-6 Luna    |                 $0.01 |                         $0.125 |                        $0.25 |

Cached input is cheaper than standard input. Cache writes have separate pricing and must not be treated as cache reads.

### 3.3 Batch Pricing

For the selected models, the documented Batch rates are:

| Model         | Batch Input ($/MTok) | Batch Output ($/MTok) |
| ------------- | -------------------: | --------------------: |
| GPT-6.3 Astra |                $4.00 |                $20.00 |
| GPT-6.2 Sol   |                $1.00 |                 $5.00 |
| GPT-6 Luna    |                $0.05 |                 $0.25 |

Batch processing is intended for eligible asynchronous workloads. Do not confuse Batch pricing with Fast or Ultrafast processing.

### 3.4 Calculation Notes

[OpenAI API pricing](https://developers.openai.com/api/docs/pricing) applies long rates above 272,000 input tokens. Long input/output/cached rates are 16/60/0.80 for Astra, 4/15/0.20 for Sol and 0.20/0.75/0.02 for Luna in USD/MTok. Batch input and output are half those rates.

- Use Standard rates for the baseline.
- Apply cached input rates only to eligible repeated-prefix tokens.
- Account for cache writes separately when applicable.
- Apply Batch rates only to eligible requests.
- Do not apply Fast or Ultrafast pricing as a Batch discount.

## 4. Anthropic

**Official pricing source:**  
https://platform.claude.com/docs/en/about-claude/pricing

**Model documentation:**  
https://platform.claude.com/docs/en/models/overview

### 4.1 Standard API Pricing

| Model                                   | API Model ID        | Input ($/MTok) | Output ($/MTok) |
| --------------------------------------- | ------------------- | -------------: | --------------: |
| Claude Fable 5.2                        | `claude-fable-5-2`  |          $8.00 |          $40.00 |
| Claude Sonnet 5.5                       | `claude-sonnet-5-5` |          $2.00 |          $10.00 |
| Claude Haiku 5.5 (prompts ≤100K tokens) | `claude-haiku-5-5`  |          $0.10 |           $0.50 |
| Claude Haiku 5.5 (prompts >100K tokens) | `claude-haiku-5-5`  |          $0.50 |           $2.50 |

### 4.2 Prompt Caching

The following cache rates reflect the documented 5-minute cache pricing.

| Model                            | Cached Read ($/MTok) | Cache Write ($/MTok) |
| -------------------------------- | -------------------: | -------------------: |
| Claude Fable 5.2                 |                $0.20 |               $10.00 |
| Claude Sonnet 5.5                |                $0.10 |                $2.50 |
| Claude Haiku 5.5 (prompts ≤100K) |                $0.01 |               $0.125 |
| Claude Haiku 5.5 (prompts >100K) |                $0.05 |               $0.625 |

### 4.3 Batch Processing

Anthropic documents a 50% discount for eligible Batch API input and output tokens.

| Model                            | Batch Input ($/MTok) | Batch Output ($/MTok) |
| -------------------------------- | -------------------: | --------------------: |
| Claude Fable 5.2                 |                $4.00 |                $20.00 |
| Claude Sonnet 5.5                |                $1.00 |                 $5.00 |
| Claude Haiku 5.5 (prompts ≤100K) |                $0.05 |                 $0.25 |
| Claude Haiku 5.5 (prompts >100K) |                $0.25 |                 $1.25 |

### 4.4 Calculation Notes

- Haiku pricing depends on prompt length.
- Cache reads and cache writes have different prices.
- Batch pricing applies only to eligible asynchronous requests.
- Do not assume cache and Batch discounts can be stacked without checking the provider's current rules.

## 5. Google Gemini

Reviewed 2026-12-21 against the Gemini Developer API [pricing table](https://aistudio.google.com/docs/pricing), [models](https://aistudio.google.com/docs/models), [caching guide](https://aistudio.google.com/docs/caching) and [Batch API](https://ai.google.dev/gemini-api/docs/batch-api). Text rates below are USD per million tokens. Batch has a 24-hour turnaround target. TokenTuner keeps cache and batch traffic separate even where Google publishes a cached batch price.

[Gemini Carbon](https://aistudio.google.com/docs/models/gemini-4-carbon) is stable and paid-only. Count billed thinking tokens in output. The estimator uses the normal synchronous output cap of 65,536 within a shared 1,048,576-token input-plus-output window. Optional long decode is outside scope. No 200K price step applies to Carbon.

Carbon uses implicit caching only. Google lists a 4,096-token minimum for Carbon, 3.8 Flash, 3.6 Flash and 3.1 Pro Preview. TokenTuner also applies that conservative floor to 3.1 Flash-Lite, whose exact minimum was not established in the general guide. The cache hit rate is not guaranteed. Google announces a 1.25× default Gemini 4 write rate from January 12, 2027 with opt-out. Revisit pricing before that date. The current snapshot excludes that future surcharge.

**Official pricing source:**  
https://aistudio.google.com/docs/pricing

**Model documentation:**  
https://aistudio.google.com/docs/models

[Google's alias notice](https://aistudio.google.com/docs/models/gemini-3.5-flash) maps 3.5 Flash to 3.6 Flash. [Google pricing](https://aistudio.google.com/docs/pricing#gemini-3.6-flash) lists promotional rates through December 31, 2026. Recheck before January 1, 2027. Published post-promotion rates double the 3.6 and 3.8 Flash entries below. The engine switches these rates on January 1, 2027 UTC. See the [3.8 Flash rate table](https://aistudio.google.com/docs/models/gemini-3.8-flash#pricing).

### 5.1 Standard API Pricing

| Model                  | API Model ID             | Input ($/MTok) | Output ($/MTok) |
| ---------------------- | ------------------------ | -------------: | --------------: |
| Gemini Carbon          | `gemini-4-carbon`        |          $4.00 |          $20.00 |
| Gemini 3.1 Pro Preview | `gemini-3.1-pro-preview` |          $2.00 |          $12.00 |
| Gemini 3.8 Flash       | `gemini-3.8-flash`       |          $0.75 |           $3.75 |
| Gemini 3.6 Flash       | `gemini-3.6-flash`       |          $0.75 |           $3.75 |
| Gemini 3.1 Flash-Lite  | `gemini-3.1-flash-lite`  |          $0.25 |           $1.50 |

Gemini 3.1 Pro Preview uses different rates for prompts above 200K tokens:

| Model                  | Input ($/MTok) | Output ($/MTok) |
| ---------------------- | -------------: | --------------: |
| Gemini 3.1 Pro Preview |          $4.00 |          $18.00 |

The standard rates above are the paid-tier baseline rates. Free-tier pricing is not used in this project.

### 5.2 Prompt Caching

Google documents cached input pricing for the selected models.

| Model                  | Cached Input ($/MTok) | Cache Storage ($/MTok-hour) |
| ---------------------- | --------------------: | --------------------------: |
| Gemini Carbon          |                 $0.20 |          Implicit only |
| Gemini 3.1 Pro Preview |                 $0.20 |                       $4.50 |
| Gemini 3.8 Flash       |                 $0.075 |                      $0.50 |
| Gemini 3.6 Flash       |                 $0.075 |                      $0.50 |
| Gemini 3.1 Flash-Lite  |                $0.025 |                       $1.00 |

For Gemini 3.1 Pro Preview prompts above 200K tokens, the cached input rate is $0.40 per MTok.

Cache storage is charged separately based on the number of cached tokens and storage duration. It is not included in the cached input token price.

### 5.3 Batch Processing

Google documents a 50% Batch discount for eligible requests.

| Model                  | Batch Input ($/MTok) | Batch Output ($/MTok) |
| ---------------------- | -------------------: | --------------------: |
| Gemini Carbon          |                $2.00 |                $10.00 |
| Gemini 3.1 Pro Preview |                $1.00 |                 $6.00 |
| Gemini 3.8 Flash       |                $0.375 |                $1.875 |
| Gemini 3.6 Flash       |                $0.375 |                $1.875 |
| Gemini 3.1 Flash-Lite  |               $0.125 |                 $0.75 |

For Gemini 3.1 Pro Preview prompts above 200K tokens, Batch input is $2.00 and Batch output is $9.00 per MTok.

These [Batch cached input rates](https://aistudio.google.com/docs/pricing) are for reference only. TokenTuner does not collect batch-specific cache hits. It prices batch inputs and outputs at ordinary batch rates and credits standard cache hits only on separate non-batch, non-routed traffic. This can overestimate costs for workloads with real cache hits inside a batch.

| Model                  | Batch Cached Input ($/MTok) |
| ---------------------- | --------------------------: |
| Gemini Carbon          |                       $0.10 |
| Gemini 3.1 Pro Preview | $0.20 through 200K, $0.40 above |
| Gemini 3.8 Flash       |                     $0.0375 |
| Gemini 3.6 Flash       |                     $0.0375 |
| Gemini 3.1 Flash-Lite  |                     $0.0125 |

### 5.4 Calculation Notes

- Use paid-tier Standard rates as the baseline.
- Gemini 3.1 Pro Preview must be identified as Preview.
- [3.1 Pro Preview](https://aistudio.google.com/docs/models/gemini-3.1-pro-preview) uses average input per request. At 200,000 tokens the lower rates apply. From 200,001 the higher rates apply to the entire request, including output. Split mixed prompt lengths into separate workloads.
- Apply cached input rates only to eligible repeated-prefix tokens.
- Cache storage is a separate hourly charge.
- Explicit cache pricing uses known total prefix-hours. Blank or zero selects implicit caching.
- Apply Batch rates only to eligible asynchronous requests.
- Do not count the same request share as both a separate Batch saving and a separate Standard cache saving. The engine excludes this combination from the limited search.
- Do not mix free-tier and paid-tier pricing.

## 6. Mistral

**Official pricing source:**  
https://docs.mistral.ai/inference/pricing

**Model documentation:**  
https://docs.mistral.ai/inference/models

### 6.1 Standard API Pricing

| Model           | API Model ID         | Input ($/MTok) | Output ($/MTok) |
| --------------- | -------------------- | -------------: | --------------: |
| Mistral Large 4 | `mistral-large-4-0`    |          $0.70 |           $2.10 |
| Mistral Small 4 | `mistral-small-2603` |          $0.15 |           $0.60 |
| Ministral 3B    | `ministral-3b-2512`  |          $0.10 |           $0.10 |

### 6.2 Prompt Caching

| Model           | Cached Input ($/MTok) |
| --------------- | --------------------: |
| Mistral Large 4 |                 $0.07 |
| Mistral Small 4 |        Not documented |
| Ministral 3B    |        Not documented |

### 6.3 Batch Processing

[Mistral batch processing](https://docs.mistral.ai/inference/batch-processing) lists a 50% discount for eligible batch requests. Model references include [Large 4](https://docs.mistral.ai/models/mistral-large-4-0), [Small 4](https://docs.mistral.ai/models/mistral-small-4-0-26-03) and [Ministral 3B](https://docs.mistral.ai/models/ministral-3-3b-25-12). The current standard table has no cached price for the two smaller models.

### 6.4 Calculation Notes

- Use the standard input and output rates for the baseline.
- Apply cached input rates only to eligible cached tokens.
- Do not invent a Batch discount.

## 7. DeepSeek

**Official pricing source:**  
https://api-docs.deepseek.com/quick_start/pricing/

**API documentation:**  
https://api-docs.deepseek.com/

DeepSeek pricing varies by peak and off-peak periods. The rates below are recorded separately.

### 7.1 Peak Pricing

| Model               | API Model ID      | Cache-Miss Input ($/MTok) | Cache-Hit Input ($/MTok) | Output ($/MTok) |
| ------------------- | ----------------- | ------------------------: | -----------------------: | --------------: |
| DeepSeek V4 Pro     | `deepseek-v4-pro` |                     $1.32 |                   $0.044 |           $3.96 |
| DeepSeek V4.1 Flash | `deepseek-flash`  |                     $0.30 |                   $0.006 |           $1.20 |

### 7.2 Off-Peak Pricing

| Model               | API Model ID      | Cache-Miss Input ($/MTok) | Cache-Hit Input ($/MTok) | Output ($/MTok) |
| ------------------- | ----------------- | ------------------------: | -----------------------: | --------------: |
| DeepSeek V4 Pro     | `deepseek-v4-pro` |                     $0.66 |                   $0.022 |           $1.98 |
| DeepSeek V4.1 Flash | `deepseek-flash`  |                     $0.15 |                   $0.003 |           $0.60 |

### 7.3 Peak Period Definition

The documented peak periods are:

- Monday to Friday: 01:00–04:00 UTC
- Monday to Friday: 06:00–10:00 UTC
- Chinese public holidays are excluded from the peak schedule.

All other periods are treated as off-peak under the documented schedule.

### 7.4 Calculation Notes

- Cache-hit and cache-miss input tokens have different rates.
- Peak and off-peak rates must not be mixed in one calculation without a defined workload distribution.
- The cost engine should use a clearly defined pricing scenario rather than silently selecting a rate based on the current clock.
- If the workload's peak/off-peak distribution is unknown, disclose the assumption used in the estimate.
- Only two current API models are included in the verified project catalog. Do not invent a third model to fill a tier.

## 8. Groq

**Official pricing source:**  
https://console.groq.com/docs/models

**Model documentation:**  
https://console.groq.com/docs/models

### 8.1 Standard API Pricing

| Model        | API Model ID          | Input ($/MTok) | Output ($/MTok) | Availability |
| ------------ | --------------------- | -------------: | --------------: | ------------ |
| GPT-OSS 120B | `openai/gpt-oss-120b` |          $0.33 |           $0.71 | Production   |
| Qwen 3.8 27B | `qwen/qwen3.8-27b`    |          $0.80 |           $4.00 | Preview      |
| GPT-OSS 20B  | `openai/gpt-oss-20b`  |          $0.17 |           $0.36 | Production   |

### 8.2 Prompt Caching

Groq documents automatic prompt caching for the selected GPT-OSS models.

| Model        | Cached Input ($/MTok) |
| ------------ | --------------------: |
| GPT-OSS 120B |                 $0.17 |
| GPT-OSS 20B  |                 $0.09 |
| Qwen 3.8 27B |        Not documented |

The documented caching discount is 50% for supported GPT-OSS models.

Do not apply this caching discount to Qwen 3.8 27B.

### 8.3 Batch Processing

[Groq batch processing](https://console.groq.com/docs/batch) documents a 50% Batch discount for eligible requests.

Batch pricing and prompt caching discounts do not stack. The Batch discount takes precedence when both would otherwise apply.

### 8.4 Calculation Notes

- Check model availability before recommending a Preview model.
- Apply cached input pricing only to supported GPT-OSS models.
- Do not assume Qwen has the same cache pricing.
- Do not stack Batch and cache discounts.

## 9. Cross-Provider Pricing Comparison

The following table summarizes the standard input and output rates used by the application.

| Provider      | Model                  | Input ($/MTok) | Output ($/MTok) |
| ------------- | ---------------------- | -------------: | --------------: |
| OpenAI        | GPT-6.3 Astra          |          $8.00 |          $40.00 |
| OpenAI        | GPT-6.2 Sol            |          $2.00 |          $10.00 |
| OpenAI        | GPT-6 Luna             |          $0.10 |           $0.50 |
| Anthropic     | Claude Fable 5.2       |          $8.00 |          $40.00 |
| Anthropic     | Claude Sonnet 5.5      |          $2.00 |          $10.00 |
| Anthropic     | Claude Haiku 5.5       |          $0.10 |           $0.50 |
| Google Gemini | Gemini Carbon          |          $4.00 |          $20.00 |
| Google Gemini | Gemini 3.1 Pro Preview |          $2.00 |          $12.00 |
| Google Gemini | Gemini 3.8 Flash       |          $0.75 |           $3.75 |
| Google Gemini | Gemini 3.6 Flash       |          $0.75 |           $3.75 |
| Google Gemini | Gemini 3.1 Flash-Lite  |          $0.25 |           $1.50 |
| Mistral       | Mistral Large 4        |          $0.70 |           $2.10 |
| Mistral       | Mistral Small 4        |          $0.15 |           $0.60 |
| Mistral       | Ministral 3B           |          $0.10 |           $0.10 |
| DeepSeek      | DeepSeek V4 Pro        |      $1.32\*\* |       $3.96\*\* |
| DeepSeek      | DeepSeek V4.1 Flash    |      $0.30\*\* |       $1.20\*\* |
| Groq          | GPT-OSS 120B           |          $0.33 |           $0.71 |
| Groq          | Qwen 3.8 27B           |          $0.80 |           $4.00 |
| Groq          | GPT-OSS 20B            |          $0.17 |           $0.36 |

\*\* DeepSeek rates shown here are peak cache-miss input and peak output rates. Off-peak and cache-hit rates are documented separately above.

This comparison is informational. A fair workload estimate must account for caching, Batch eligibility, context thresholds, and provider-specific pricing conditions.

## 10. Verification and Maintenance

Before final submission:

1. Recheck every selected model's API ID against the provider's official model documentation.
2. Recheck standard input and output rates.
3. Recheck cache read and cache write or storage rates.
4. Recheck Batch eligibility and discount conditions.
5. Confirm whether any selected model is Preview, deprecated, or unavailable.
6. Confirm DeepSeek peak/off-peak definitions.
7. Update the verification date whenever prices are checked again.
8. Keep the application model catalog and this pricing document consistent.

## 11. Pricing Sources

### OpenAI

- Pricing: https://developers.openai.com/api/docs/pricing
- Models: https://developers.openai.com/api/docs/models

### Anthropic

- Pricing: https://platform.claude.com/docs/en/about-claude/pricing
- Models: https://platform.claude.com/docs/en/models/overview

### Google Gemini

- Pricing: https://aistudio.google.com/docs/pricing
- Models: https://aistudio.google.com/docs/models

### Mistral

- Pricing: https://docs.mistral.ai/inference/pricing
- Models: https://docs.mistral.ai/inference/models

### DeepSeek

- Pricing: https://api-docs.deepseek.com/quick_start/pricing/
- API documentation: https://api-docs.deepseek.com/

### Groq

- Pricing: https://console.groq.com/docs/models
- Models: https://console.groq.com/docs/models
- GPT-OSS 120B: https://console.groq.com/docs/model/openai/gpt-oss-120b
- GPT-OSS 20B: https://console.groq.com/docs/model/openai/gpt-oss-20b
- Qwen 3.8 27B: https://console.groq.com/docs/model/qwen/qwen3.8-27b

## 12. Final Pricing Assumptions

The cost optimizer must:

- Use standard input and output rates as the baseline.
- Apply caching only to eligible repeated-prefix tokens.
- Apply Batch discounts only to requests eligible for asynchronous processing.
- Avoid double-counting cache and Batch savings.
- Keep cache writes and cache storage separate from cache reads.
- Respect provider-specific model availability and context thresholds.
- Handle DeepSeek peak and off-peak pricing as separate scenarios.
- Avoid assuming unsupported discounts or missing prices.
- Gemini explicit storage uses known monthly prefix-hours only.
- Keep pricing calculations deterministic and independent of AI-generated arithmetic.

All prices are subject to change. Official provider pricing documentation is the source of truth.

## Coverage recheck · 2026-12-20

The Credex brief requests a flagship, middle and smallest model per provider. [DeepSeek's direct API table](https://api-docs.deepseek.com/quick_start/pricing/) lists deepseek-flash (V4.1 Flash 1214) and deepseek-v4-pro (V4 Pro 0813). The older V4 Flash and experimental vision aliases resolve to the same Flash service and price. Neither provides independent mid-tier pricing or quality evidence. Both active text endpoints list 1M context and 384K maximum output. A follow-up check of the linked table still found no third independently priced endpoint. Keep two distinct options until a third has an independent price, available identifier, limits and evidence. No additional tier inferred from thinking modes.

The baseline uses zero hits and zero routed requests. Users may supply explicit monthly assumptions after entry. A cache comparison requires at least two remaining requests. A single-request routing comparison needs at least one non-batch request and a feasible tier-1 destination. These unit comparisons are independent of the monthly plan. An editable easy share also produces a routing-only monthly comparison at standard rates where eligible. The optimizer independently evaluates disjoint allocations. Cache floors and model-specific source links are in the register above.

## TokenTuner source review · 2026-12-21

Spot checks of the [OpenAI price table](https://developers.openai.com/api/docs/pricing), [Claude pricing](https://platform.claude.com/docs/en/about-claude/pricing), [Gemini text rates](https://aistudio.google.com/docs/pricing), [Mistral rates](https://docs.mistral.ai/inference/pricing), [DeepSeek peak pricing](https://api-docs.deepseek.com/quick_start/pricing/) and [Groq hosted models](https://console.groq.com/docs/models) supplement the dated register above. They do not constitute a fresh audit of every SKU or discount. The widget and launch example use explicit hypothetical discounts. CSV records supply quantities only. The 20% commitment comes from the assignment, not a provider tariff.

### Groq comparison reservations · checked 2026-12-21

[Groq production model table](https://console.groq.com/docs/models) lists GPT-OSS 120B at $0.33 input / $0.71 output and GPT-OSS 20B at $0.17 / $0.36 per million tokens, both with 131,072 context. See [reasoning controls](https://console.groq.com/docs/reasoning). The spot-check reserves the entire context plus 512 completion tokens rounded upward to $0.0001 for each call. This is a protective allowance, separate from the workload estimate.

### Alert revision 2026-12-21.1

The first alert edition identifies the existing deployed catalog. The date is a version label, not a new verification of every provider. Each subscription records effective rates for its workload sizes. Before a price release, check the relevant official link above, record the date and affected fields, update the catalog and edition in src/lib/price-alerts.ts, then review and test the change. The worker compares effective rate fingerprints, including time-dependent changes. No provider site is scraped.
