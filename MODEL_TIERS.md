# Model Tiers and Classification

**Project:** Meterline — LLM Cost Optimizer  
**Last verified:** December 16, 2026

---

## 1. Purpose

This document defines the model catalog and project-level tier classification used by the LLM Cost Optimizer.

The three tiers are:

- **Flagship:** Models selected for demanding reasoning, complex coding, and advanced multi-step tasks.
- **Mid-tier:** Models selected for a balance of quality, speed, and cost.
- **Smallest:** Models selected for simple, repetitive, and high-volume tasks where lower cost is important.

These are project-level classifications. They are not official tier names assigned by providers, and they do not guarantee that every model in a tier performs equally well.

Model placement is based on provider documentation, published model capabilities, and the task requirements described below. These placements are initial routing recommendations, not claims that one model universally outperforms another.

---

## 2. Model Catalog

The application includes six providers:

1. OpenAI
2. Anthropic
3. Google Gemini
4. Mistral
5. DeepSeek
6. Groq (hosted open-weight models)

The catalog is a selected shortlist, not an exhaustive list of every model offered by each provider.

### 2.1 OpenAI

| Tier     | Display Name  | API Model ID    |
| -------- | ------------- | --------------- |
| Flagship | GPT-6.3 Astra | `gpt-6.3-astra` |
| Mid-tier | GPT-6.2 Sol   | `gpt-6.2-sol`   |
| Smallest | GPT-6 Luna    | `gpt-6-luna`    |

Additional model documented by the provider: GPT-6.1 Terra (`gpt-6.1-terra`).

**Official references:**

- https://platform.openai.com/pricing
- https://developers.openai.com/api/docs/models

### 2.2 Anthropic

| Tier     | Display Name      | API Model ID        |
| -------- | ----------------- | ------------------- |
| Flagship | Claude Fable 5.2  | `claude-fable-5-2`  |
| Mid-tier | Claude Sonnet 5.5 | `claude-sonnet-5-5` |
| Smallest | Claude Haiku 5.5  | `claude-haiku-5-5`  |

Additional model documented by the provider: Claude Opus 5.5.

**Official references:**

- https://claude.com/pricing
- https://docs.anthropic.com/en/docs/about-claude/models/overview

### 2.3 Google Gemini

| Tier     | Display Name          | API Model ID             | Availability |
| -------- | --------------------- | ------------------------ | ------------ |
| Flagship | Gemini 3.1 Pro        | `gemini-3.1-pro-preview` | Preview      |
| Mid-tier | Gemini 3.5 Flash      | `gemini-3.5-flash`       | Stable       |
| Smallest | Gemini 3.1 Flash-Lite | `gemini-3.1-flash-lite`  | Stable       |

Gemini 3.1 Pro is marked as Preview. Its availability and capabilities may change.

**Official references:**

- https://ai.google.dev/gemini-api/docs/models
- https://ai.google.dev/gemini-api/docs/pricing

### 2.4 Mistral

| Tier     | Display Name    | API Model ID         |
| -------- | --------------- | -------------------- |
| Flagship | Mistral Large 4 | `mistral-large-4`    |
| Mid-tier | Mistral Small 4 | `mistral-small-2603` |
| Smallest | Ministral 3B    | `ministral-3b-2512`  |

**Official references:**

- https://docs.mistral.ai/inference/models
- https://docs.mistral.ai/inference/pricing

### 2.5 DeepSeek

| Tier     | Display Name                                       | API Model ID      |
| -------- | -------------------------------------------------- | ----------------- |
| Flagship | DeepSeek V4 Pro                                    | `deepseek-v4-pro` |
| Mid-tier | Not available in the verified selected API catalog | —                 |
| Smallest | DeepSeek V4.1 Flash                                | `deepseek-flash`  |

Only two models are included because these are the verified API model IDs used in this project catalog.

A third model is not invented merely to fill a tier.

The application must not silently recommend a non-existent DeepSeek Mid-tier model. If the selected quality requirement needs a Mid-tier option, the recommendation logic must explain that the selected DeepSeek catalog does not contain one.

**Official references:**

- https://api-docs.deepseek.com/quick_start/pricing/
- https://api-docs.deepseek.com/

### 2.6 Groq — Hosted Open-Weight Models

| Tier     | Display Name | API Model ID          | Availability |
| -------- | ------------ | --------------------- | ------------ |
| Flagship | GPT-OSS 120B | `openai/gpt-oss-120b` | Production   |
| Mid-tier | Qwen 3.8 27B | `qwen/qwen3.8-27b`    | Preview      |
| Smallest | GPT-OSS 20B  | `openai/gpt-oss-20b`  | Production   |

Qwen 3.8 27B is marked as Preview. Its availability and pricing may change. It should not be treated as a stable production model without checking Groq's current documentation.

**Official references:**

- https://console.groq.com/docs/models
- https://console.groq.com/docs/model/openai/gpt-oss-120b
- https://console.groq.com/docs/model/openai/gpt-oss-20b
- https://console.groq.com/docs/model/qwen/qwen3.8-27b

---

## 3. Tier Summary

| Provider      | Flagship                 | Mid-tier               | Smallest              |
| ------------- | ------------------------ | ---------------------- | --------------------- |
| OpenAI        | GPT-6.3 Astra            | GPT-6.2 Sol            | GPT-6 Luna            |
| Anthropic     | Claude Fable 5.2         | Claude Sonnet 5.5      | Claude Haiku 5.5      |
| Google Gemini | Gemini 3.1 Pro (Preview) | Gemini 3.5 Flash       | Gemini 3.1 Flash-Lite |
| Mistral       | Mistral Large 4          | Mistral Small 4        | Ministral 3B          |
| DeepSeek      | DeepSeek V4 Pro          | Not available          | DeepSeek V4.1 Flash   |
| Groq          | GPT-OSS 120B             | Qwen 3.8 27B (Preview) | GPT-OSS 20B           |

---

## 4. Quality Requirement Mapping

The application uses the user's quality requirement to guide model selection.

| User Requirement    | Preferred Tier |
| ------------------- | -------------- |
| Must stay frontier  | Flagship       |
| Good enough is fine | Mid-tier       |
| Cheapest that works | Smallest       |

This mapping is a starting recommendation. The application should also consider task type, model availability, and pricing.

For DeepSeek, the absence of a verified Mid-tier model means the application must not silently invent one. It should use an available alternative or explain that the requested tier is unavailable.

Preview models must be identified in recommendation results. A Preview model should not be presented as a stable production choice.

---

## 5. Task-Specific Model Classification

| Task Type                   | Recommended Starting Tier | Reason                                                                           |
| --------------------------- | ------------------------- | -------------------------------------------------------------------------------- |
| Chat                        | Mid-tier                  | Balances response quality, latency, and cost for general conversations.          |
| Classification / Extraction | Smallest                  | Suitable for many repetitive and structured tasks.                               |
| Summarisation               | Mid-tier                  | Balances summary quality and processing cost.                                    |
| Code Generation             | Flagship                  | Complex coding and debugging may require stronger reasoning.                     |
| RAG / Q&A                   | Mid-tier                  | Suitable for answering questions using retrieved context.                        |
| Agentic / Multi-step        | Flagship                  | Planning, tool usage, and multi-step reasoning can benefit from stronger models. |

### 5.1 Evidence and Evaluation References by Task

| Task Type                   | Evidence / Reference                                                                      | How It Is Used                                                                     |
| --------------------------- | ----------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| Chat                        | [OpenAI Models](https://developers.openai.com/api/docs/models)                            | Review model capabilities and intended use cases.                                  |
| Classification / Extraction | [Berkeley Function-Calling Leaderboard](https://gorilla.cs.berkeley.edu/leaderboard.html) | Refer to structured-output and function-calling evaluation.                        |
| Summarisation               | [LiveBench](https://livebench.ai/)                                                        | Use as supporting evidence for language and reasoning capabilities.                |
| Code Generation             | [SWE-bench](https://www.swebench.com/)                                                    | Refer to software engineering and coding task performance.                         |
| RAG / Q&A                   | [Artificial Analysis](https://artificialanalysis.ai/)                                     | Compare model capabilities and cost; validate with retrieval-based test questions. |
| Agentic / Multi-step        | [Berkeley Function-Calling Leaderboard](https://gorilla.cs.berkeley.edu/leaderboard.html) | Refer to tool-calling and function-use evaluation.                                 |

### 5.2 Provider-Specific Notes

- **OpenAI:** The provider's model documentation describes model capabilities and intended use cases. Use those descriptions when refining task routing.
- **Anthropic:** The selected catalog separates higher-capability, balanced, and cost-efficient models. Check prompt-length pricing thresholds before calculating costs.
- **Google Gemini:** Gemini 3.1 Pro is Preview. Gemini Flash and Flash-Lite provide lower-cost alternatives in the selected catalog. Check current availability and pricing before production use.
- **Mistral:** The selected catalog separates Large, Small, and Ministral models. Validate task placement against current model descriptions and public benchmark evidence.
- **DeepSeek:** Only two verified API models are included in this catalog. No unsupported third model is assumed.
- **Groq:** The selected models are hosted open-weight models. Qwen 3.8 27B is Preview and must be identified as such.

---

## 6. Benchmark and Evaluation References

The following public resources can help validate model suitability for different tasks:

- [Artificial Analysis](https://artificialanalysis.ai/)
- [LiveBench](https://livebench.ai/)
- [SWE-bench](https://www.swebench.com/)
- [Berkeley Function-Calling Leaderboard](https://gorilla.cs.berkeley.edu/leaderboard.html)
- [OpenAI model documentation](https://developers.openai.com/api/docs/models)
- [Anthropic model documentation](https://docs.anthropic.com/en/docs/about-claude/models/overview)
- [Gemini model documentation](https://ai.google.dev/gemini-api/docs/models)
- [Mistral model documentation](https://docs.mistral.ai/inference/models)
- [DeepSeek API documentation](https://api-docs.deepseek.com/)
- [Groq model documentation](https://console.groq.com/docs/models)

Benchmarks should be selected according to the workload. For example, coding benchmarks are relevant to code generation, while function-calling evaluations are relevant to agentic workloads.

---

## 7. Important Notes

1. Model tiers are project-level classifications, not official provider classifications.
2. The catalog is a selected shortlist and may not contain every model available from a provider.
3. Model availability, API identifiers, and prices can change.
4. Preview models must be clearly identified.
5. A model should not be recommended if it is unavailable for the required API use.
6. Model selection should consider quality, cost, latency, and workload requirements together.
7. All model IDs must be rechecked against official provider documentation before production integration.
8. The DeepSeek catalog currently contains two verified model entries; no unsupported third model is assumed.
9. Benchmark references support the initial routing assumptions; they do not represent tests performed by Meterline.
10. The application and this document must use matching provider names, model display names, and API model IDs.
