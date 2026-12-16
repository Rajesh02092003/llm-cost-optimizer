# API Pricing Sources

**Project:** Meterline — LLM Cost Optimizer  
**Last verified:** December 16, 2026  
**Currency:** USD  
**Pricing unit:** USD per 1 million tokens (USD/MTok)

## 1. Purpose

This document records the API pricing references used by the LLM Cost Optimizer.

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

## 3. OpenAI

**Official pricing source:**  
https://platform.openai.com/pricing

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

- Use Standard rates for the baseline.
- Apply cached input rates only to eligible repeated-prefix tokens.
- Account for cache writes separately when applicable.
- Apply Batch rates only to eligible requests.
- Do not apply Fast or Ultrafast pricing as a Batch discount.

## 4. Anthropic

**Official pricing source:**  
https://claude.com/pricing

**Model documentation:**  
https://docs.anthropic.com/en/docs/about-claude/models/overview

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

**Official pricing source:**  
https://ai.google.dev/gemini-api/docs/pricing

**Model documentation:**  
https://ai.google.dev/gemini-api/docs/models

### 5.1 Standard API Pricing

| Model                  | API Model ID             | Input ($/MTok) | Output ($/MTok) |
| ---------------------- | ------------------------ | -------------: | --------------: |
| Gemini 3.1 Pro Preview | `gemini-3.1-pro-preview` |          $2.00 |          $12.00 |
| Gemini 3.5 Flash       | `gemini-3.5-flash`       |          $1.50 |           $9.00 |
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
| Gemini 3.1 Pro Preview |                 $0.20 |                       $4.50 |
| Gemini 3.5 Flash       |                 $0.15 |                       $1.00 |
| Gemini 3.1 Flash-Lite  |                $0.025 |                       $1.00 |

For Gemini 3.1 Pro Preview prompts above 200K tokens, the cached input rate is $0.40 per MTok.

Cache storage is charged separately based on the number of cached tokens and storage duration. It is not included in the cached input token price.

### 5.3 Batch Processing

Google documents a 50% Batch discount for eligible requests.

| Model                  | Batch Input ($/MTok) | Batch Output ($/MTok) |
| ---------------------- | -------------------: | --------------------: |
| Gemini 3.1 Pro Preview |                $1.00 |                 $6.00 |
| Gemini 3.5 Flash       |                $0.75 |                 $4.50 |
| Gemini 3.1 Flash-Lite  |               $0.125 |                 $0.75 |

For Gemini 3.1 Pro Preview prompts above 200K tokens, Batch input is $2.00 and Batch output is $9.00 per MTok.

For cached tokens processed through Batch, the documented cached input rates are:

| Model                  | Batch Cached Input ($/MTok) |
| ---------------------- | --------------------------: |
| Gemini 3.1 Pro Preview |                       $0.20 |
| Gemini 3.5 Flash       |                      $0.075 |
| Gemini 3.1 Flash-Lite  |                     $0.0125 |

### 5.4 Calculation Notes

- Use paid-tier Standard rates as the baseline.
- Gemini 3.1 Pro Preview must be identified as Preview.
- Respect the 200K prompt-length pricing threshold for Gemini 3.1 Pro Preview.
- Apply cached input rates only to eligible repeated-prefix tokens.
- Cache storage is a separate hourly charge.
- The workload form does not collect cache lifetime. For the initial estimate, assume one hour of cache storage and disclose this assumption in the results.
- Apply Batch rates only to eligible asynchronous requests.
- Do not count the same request share as both a separate Batch saving and a separate Standard cache saving. Use the provider's documented Batch cached-token rate where applicable.
- Do not mix free-tier and paid-tier pricing.

## 6. Mistral

**Official pricing source:**  
https://docs.mistral.ai/inference/pricing

**Model documentation:**  
https://docs.mistral.ai/inference/models

### 6.1 Standard API Pricing

| Model           | API Model ID         | Input ($/MTok) | Output ($/MTok) |
| --------------- | -------------------- | -------------: | --------------: |
| Mistral Large 4 | `mistral-large-4`    |          $0.70 |           $2.10 |
| Mistral Small 4 | `mistral-small-2603` |          $0.15 |           $0.60 |
| Ministral 3B    | `ministral-3b-2512`  |          $0.10 |           $0.10 |

### 6.2 Prompt Caching

| Model           | Cached Input ($/MTok) |
| --------------- | --------------------: |
| Mistral Large 4 |                 $0.07 |
| Mistral Small 4 |                $0.015 |
| Ministral 3B    |                 $0.01 |

### 6.3 Batch Processing

A Batch discount rate for the selected models has not been confirmed in this pricing record.

Do not apply an assumed Batch discount.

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
https://groq.com/pricing/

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

Groq documents a 50% Batch discount for eligible requests.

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
| Google Gemini | Gemini 3.1 Pro Preview |          $2.00 |          $12.00 |
| Google Gemini | Gemini 3.5 Flash       |          $1.50 |           $9.00 |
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

- Pricing: https://platform.openai.com/pricing
- Models: https://developers.openai.com/api/docs/models

### Anthropic

- Pricing: https://claude.com/pricing
- Models: https://docs.anthropic.com/en/docs/about-claude/models/overview

### Google Gemini

- Pricing: https://ai.google.dev/gemini-api/docs/pricing
- Models: https://ai.google.dev/gemini-api/docs/models

### Mistral

- Pricing: https://docs.mistral.ai/inference/pricing
- Models: https://docs.mistral.ai/inference/models

### DeepSeek

- Pricing: https://api-docs.deepseek.com/quick_start/pricing/
- API documentation: https://api-docs.deepseek.com/

### Groq

- Pricing: https://groq.com/pricing/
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
- Use a one-hour cache-storage assumption for Gemini estimates until cache lifetime is collected from the user, and disclose it.
- Keep pricing calculations deterministic and independent of AI-generated arithmetic.

All prices are subject to change. Official provider pricing documentation is the source of truth.
