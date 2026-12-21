# Model Tiers and Classification

**Project:** TokenTuner by Meterline
**Original tier review:** December 16, 2026

The task eligibility review followed on December 20. The December 21 notes cover specific provider updates, including Gemini. These dates do not imply that every placement was reverified.

---

## 1. Purpose

This document defines the model catalog and quality tiers used by TokenTuner.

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

- https://developers.openai.com/api/docs/pricing
- https://developers.openai.com/api/docs/models

### 2.2 Anthropic

| Tier     | Display Name      | API Model ID        |
| -------- | ----------------- | ------------------- |
| Flagship | Claude Fable 5.2  | `claude-fable-5-2`  |
| Mid-tier | Claude Sonnet 5.5 | `claude-sonnet-5-5` |
| Smallest | Claude Haiku 5.5  | `claude-haiku-5-5`  |

Additional model documented by the provider: Claude Opus 5.5.

**Official references:**

- https://platform.claude.com/docs/en/about-claude/pricing
- https://platform.claude.com/docs/en/models/overview

### 2.3 Google Gemini

| Tier     | Display Name          | API Model ID             | Availability |
| -------- | --------------------- | ------------------------ | ------------ |
| Flagship | Gemini Carbon         | `gemini-4-carbon`        | Stable       |
| Frontier | Gemini 3.1 Pro        | `gemini-3.1-pro-preview` | Preview      |
| Mid-tier | Gemini 3.8 Flash      | `gemini-3.8-flash`       | Stable       |
| Mid-tier | Gemini 3.6 Flash      | `gemini-3.6-flash`       | Stable       |
| Smallest | Gemini 3.1 Flash-Lite | `gemini-3.1-flash-lite`  | Stable       |

Reviewed 2026-12-21. [Google’s model directory](https://aistudio.google.com/docs/models) identifies Carbon as its strongest reasoning model. Keep 3.1 Pro Preview separately so existing workloads retain their own rates and context rules. Both qualify for the project's tier 3. A cheaper eligible preview may be recommended. Check availability and quality before switching.

[Gemini 4 Carbon](https://aistudio.google.com/docs/models/gemini-4-carbon) is TokenTuner’s flagship reasoning model. [Gemini 3.8 Flash](https://aistudio.google.com/docs/models/gemini-3.8-flash) is the current flagship Flash option in our selected catalog. Google lists it as stable and describes it as its most intelligent Flash model. We retain Gemini 3.6 Flash for compatibility with existing workloads. Both Flash versions occupy TokenTuner’s mid-tier, and the estimator keeps the user’s version when prices tie. Neither has a published shutdown date as of 2026-12-21.

Google's [lifecycle table](https://aistudio.google.com/docs/deprecations) lists May 7, 2027 as the earliest possible shutdown of 3.1 Flash-Lite and recommends [3.5 Flash-Lite](https://aistudio.google.com/docs/models/gemini-3.5-flash-lite). Reassess before then. Never silently reprice one as the other.

**Official references:**

- https://aistudio.google.com/docs/models
- https://aistudio.google.com/docs/pricing

### 2.4 Mistral

| Tier     | Display Name    | API Model ID         |
| -------- | --------------- | -------------------- |
| Flagship | Mistral Large 4 | `mistral-large-4-0`    |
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
| Google Gemini | Gemini Carbon | Gemini 3.8 Flash | Gemini 3.1 Flash-Lite |
| Mistral       | Mistral Large 4          | Mistral Small 4        | Ministral 3B          |
| DeepSeek      | DeepSeek V4 Pro          | Not available          | DeepSeek V4.1 Flash   |
| Groq          | GPT-OSS 120B             | Qwen 3.8 27B (Preview) | GPT-OSS 20B           |

---

## 4. Quality Requirement Mapping

The application uses the user's quality requirement to guide model selection.

| User Requirement    | Minimum quality level |
| ------------------- | --------------------: |
| Must stay frontier  | 3 |
| Good enough is fine | 2 |
| Cheapest that works | 1 |

The engine uses the higher of the user’s minimum and the task-specific quality floor in section 5. For example, code generation requires level 3 even when the user selects “Cheapest that works.” Both Gemini Carbon and Gemini 3.1 Pro Preview meet level 3.

For DeepSeek, the absence of a verified Mid-tier model means the application must not silently invent one. It should use an available alternative or explain that the requested tier is unavailable.

Preview models must be identified in recommendation results. A Preview model should not be presented as a stable production choice.

---

## 5. Task-Specific Model Classification

| Task Type                   | Task minimum quality level | Reason                                                                           |
| --------------------------- | ------------------------- | -------------------------------------------------------------------------------- |
| Chat                        | 2 | Balances response quality, latency, and cost for general conversations.          |
| Classification / Extraction | 1 | Suitable for many repetitive and structured tasks.                               |
| Summarisation               | 2 | Balances summary quality and processing cost.                                    |
| Code Generation             | 3 | Complex coding and debugging may require stronger reasoning.                     |
| RAG / Q&A                   | 2 | Suitable for answering questions using retrieved context.                        |
| Agentic / Multi-step        | 3 | Planning, tool usage, and multi-step reasoning can benefit from stronger models. |

### 5.1 Evidence and Evaluation References by Task

| Task Type                   | Evidence / Reference                                                                      | How It Is Used                                                                     |
| --------------------------- | ----------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| Chat                        | [OpenAI Models](https://developers.openai.com/api/docs/models)                            | Review model capabilities and intended use cases.                                  |
| Classification / Extraction | [Berkeley Function-Calling Leaderboard](https://gorilla.cs.berkeley.edu/leaderboard.html) | Refer to structured-output and function-calling evaluation.                        |
| Summarisation               | [LiveBench](https://livebench.ai/)                                                        | Use to evaluate language and reasoning capabilities in future tests.                |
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
- [Anthropic model documentation](https://platform.claude.com/docs/en/models/overview)
- [Gemini model documentation](https://aistudio.google.com/docs/models)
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
9. Provider documentation and published model capabilities inform the initial quality classifications. The listed benchmark resources provide a framework for further validation. No independent benchmark testing or numerical quality equivalence is claimed.
10. The application and this document must use matching provider names, model display names, and API model IDs.

## 8. Task eligibility evidence

These are qualitative judgments from published model cards. The initial task eligibility review was on 2026-12-20. See the provider sections for later updates. No benchmark was run and no numerical score is inferred. For each exact ID, the task group gives the permitted uses before applying user preference and token limits.

- **1** permits classification/extraction.
- **2** adds chat, summarisation and RAG/Q&A to group 1.
- **3** adds code generation and agentic/multi-step work to group 2.

A higher preference can only tighten this floor, including on routed traffic. These groups are deliberately conservative. A provider describing coding or tool use does not establish a quality guarantee. In particular, RAG quality depends on retrieval, and production changes need evaluation on representative inputs.

| Model source and ID | Group | Provider evidence and project rationale |
|---|---:|---|
| [gpt-6.3-astra](https://developers.openai.com/api/docs/models/gpt-6.3-astra) | 3 | Complex coding and iterative reasoning support the multi-step placement. |
| [gpt-6.2-sol](https://developers.openai.com/api/docs/models/gpt-6.2-sol) | 2 | Everyday work at scale supports conversational and document tasks. Reserve the most demanding tasks for Astra. |
| [gpt-6-luna](https://developers.openai.com/api/docs/models/gpt-6-luna) | 1 | Focused high-volume work fits repetitive tagging. |
| [claude-fable-5-2](https://platform.claude.com/docs/en/models/overview) | 3 | Long-horizon reasoning supports agents and code. |
| [claude-sonnet-5-5](https://platform.claude.com/docs/en/models/overview) | 2 | Speed and intelligence balance supports chat and synthesis. |
| [claude-haiku-5-5](https://platform.claude.com/docs/en/models/overview) | 1 | Provider explicitly describes extraction and classification. |
| [gemini-4-carbon](https://aistudio.google.com/docs/models/gemini-4-carbon) | 3 | Google emphasizes complex software engineering, scientific reasoning and multi-step agents. Tier placement is a project judgment. |
| [gemini-3.1-pro-preview](https://aistudio.google.com/docs/models/gemini-3.1-pro-preview) | 3 | Software engineering and precise tool execution support multi-step tasks. Confirm preview access. |
| [gemini-3.8-flash](https://aistudio.google.com/docs/models/gemini-3.8-flash) | 2 | Fast reasoning for software and enterprise workflows. Tier 2 reflects project judgment. Benchmark equivalence to 3.6 has not been established. |
| [gemini-3.6-flash](https://aistudio.google.com/docs/models/gemini-3.6-flash) | 2 | Fast general reasoning supports interactive work. Requiring tier 3 for agents is a project choice. |
| [gemini-3.1-flash-lite](https://aistudio.google.com/docs/models/gemini-3.1-flash-lite) | 1 | Lightweight extraction is an explicit use case. |
| [mistral-large-4-0](https://docs.mistral.ai/models/mistral-large-4-0) | 3 | Hybrid reasoning and agent capabilities support complex workflows. |
| [mistral-small-2603](https://docs.mistral.ai/models/mistral-small-4-0-26-03) | 2 | Instruction, reasoning and document support justify the general text tier. |
| [ministral-3b-2512](https://docs.mistral.ai/models/ministral-3-3b-25-12) | 1 | Compact instruct variant supports a conservative structured-task trial. Size alone does not measure accuracy. |
| [deepseek-v4-pro](https://api-docs.deepseek.com/news/news260813/) | 3 | Provider describes agent workflows and configurable reasoning. |
| [deepseek-flash](https://api-docs.deepseek.com/quick_start/pricing/) | 1 | Tool use and JSON modes support structured tasks. Lowest selected tier is a judgment, not a measured rank. |
| [openai/gpt-oss-120b](https://console.groq.com/docs/model/openai/gpt-oss-120b) | 3 | Hosted flagship reasoning and tool support justify evaluation on agent tasks. |
| [qwen/qwen3.8-27b](https://console.groq.com/docs/model/qwen/qwen3.8-27b) | 2 | Reasoning and structured output support general tasks. Preview status makes the assignment conservative. |
| [openai/gpt-oss-20b](https://console.groq.com/docs/model/openai/gpt-oss-20b) | 1 | Smaller hosted reasoning and structured output option for tagging. No measured inferiority is implied. |

DeepSeek lists two distinct priced text endpoints. The legacy aliases resolving to the current Flash endpoint do not create an independent mid-tier candidate. A tier-2 minimum therefore requires Pro. No cross-provider quality equivalence or leaderboard ranking is assumed.

## TokenTuner review policy

Read the model-specific provider links above together with the floors in src/lib/cost_engine.ts. Classification accepts group 1 and above. Chat, summarization and retrieval require group 2 or 3. Code generation and agentic work require group 3. The selected preference may increase a floor. These are conservative product judgments. Before switching, evaluate task-specific label accuracy, grounded answers, code tests or tool completion on representative data. No benchmark scores were measured by this project.

### Interpreting a live sample

The optional GPT-OSS comparison shows individual responses under a short completion cap. A single sample cannot validate a quality floor or change a tier. Record representative tasks, expected outputs and acceptance criteria before evaluating a switch. The DeepSeek middle-tier gap remains open until a distinct eligible endpoint is documented.
