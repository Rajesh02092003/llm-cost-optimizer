
export type ModelPricing = {
  id: string;
  name: string;
  tier: string;
  input: number;
  output: number;
  cachedInput: number;
  batchInput: number;
  batchOutput: number;
  quality: number;
};

export type WorkloadInput = {
  provider: string;
  model: string;
  monthlyRequests: string;
  inputTokens: string;
  outputTokens: string;
  taskType: string;
  qualityRequirement: string;
  repeatedPrefixShare: string;
  batchProcessingShare: string;
};

export const MODEL_PRICING: ModelPricing[] = [
  { id: "gpt-6.3-astra", name: "GPT-6.3 Astra", tier: "Flagship", input: 8, output: 40, cachedInput: 0.4, batchInput: 4, batchOutput: 20, quality: 3 },
  { id: "gpt-6.2-sol", name: "GPT-6.2 Sol", tier: "Mid-tier", input: 2, output: 10, cachedInput: 0.1, batchInput: 1, batchOutput: 5, quality: 2 },
  { id: "gpt-6-luna", name: "GPT-6 Luna", tier: "Smallest", input: 0.1, output: 0.5, cachedInput: 0.01, batchInput: 0.05, batchOutput: 0.25, quality: 1 },

  { id: "claude-fable-5-2", name: "Claude Fable 5.2", tier: "Flagship", input: 8, output: 40, cachedInput: 0.2, batchInput: 4, batchOutput: 20, quality: 3 },
  { id: "claude-sonnet-5-5", name: "Claude Sonnet 5.5", tier: "Mid-tier", input: 2, output: 10, cachedInput: 0.1, batchInput: 1, batchOutput: 5, quality: 2 },
  { id: "claude-haiku-5-5", name: "Claude Haiku 5.5", tier: "Smallest", input: 0.1, output: 0.5, cachedInput: 0.01, batchInput: 0.05, batchOutput: 0.25, quality: 1 },

  { id: "gemini-3.1-pro-preview", name: "Gemini 3.1 Pro", tier: "Flagship", input: 2, output: 12, cachedInput: 0.2, batchInput: 1, batchOutput: 6, quality: 3 },
  { id: "gemini-3.5-flash", name: "Gemini 3.5 Flash", tier: "Mid-tier", input: 1.5, output: 9, cachedInput: 0.15, batchInput: 0.75, batchOutput: 4.5, quality: 2 },
  { id: "gemini-3.1-flash-lite", name: "Gemini 3.1 Flash-Lite", tier: "Smallest", input: 0.25, output: 1.5, cachedInput: 0.025, batchInput: 0.125, batchOutput: 0.75, quality: 1 },

  { id: "mistral-large-4", name: "Mistral Large 4", tier: "Flagship", input: 0.7, output: 2.1, cachedInput: 0.07, batchInput: 0.7, batchOutput: 2.1, quality: 3 },
  { id: "mistral-small-2603", name: "Mistral Small 4", tier: "Mid-tier", input: 0.15, output: 0.6, cachedInput: 0.015, batchInput: 0.15, batchOutput: 0.6, quality: 2 },
  { id: "ministral-3b-2512", name: "Ministral 3B", tier: "Smallest", input: 0.1, output: 0.1, cachedInput: 0.01, batchInput: 0.1, batchOutput: 0.1, quality: 1 },

  { id: "deepseek-v4-pro", name: "DeepSeek V4 Pro", tier: "Flagship", input: 1.32, output: 3.96, cachedInput: 0.044, batchInput: 1.32, batchOutput: 3.96, quality: 3 },
  { id: "deepseek-flash", name: "DeepSeek V4.1 Flash", tier: "Smallest", input: 0.3, output: 1.2, cachedInput: 0.006, batchInput: 0.3, batchOutput: 1.2, quality: 1 },

  { id: "openai/gpt-oss-120b", name: "GPT-OSS 120B", tier: "Flagship", input: 0.33, output: 0.71, cachedInput: 0.17, batchInput: 0.165, batchOutput: 0.355, quality: 3 },
  { id: "qwen/qwen3.8-27b", name: "Qwen 3.8 27B", tier: "Mid-tier", input: 0.8, output: 4, cachedInput: 0.8, batchInput: 0.4, batchOutput: 2, quality: 2 },
  { id: "openai/gpt-oss-20b", name: "GPT-OSS 20B", tier: "Smallest", input: 0.17, output: 0.36, cachedInput: 0.09, batchInput: 0.085, batchOutput: 0.18, quality: 1 },
];

const perMillion = (tokens: number, price: number) =>
  (tokens / 1_000_000) * price;

export function calculateWorkloadCost(
  workload: WorkloadInput,
  model: ModelPricing,
) {
  const requests = Number(workload.monthlyRequests);
  const inputTokens = requests * Number(workload.inputTokens);
  const outputTokens = requests * Number(workload.outputTokens);

  const current =
    perMillion(inputTokens, model.input) +
    perMillion(outputTokens, model.output);

  const cacheShare = Number(workload.repeatedPrefixShare) / 100;
  const batchShare = Number(workload.batchProcessingShare) / 100;

  // Batch takes precedence over caching to avoid double-counting.
  const cacheEligible = cacheShare * (1 - batchShare);

  const cachedTokens = inputTokens * cacheEligible;
  const batchInputTokens = inputTokens * batchShare;
  const batchOutputTokens = outputTokens * batchShare;

  const optimized =
    perMillion(inputTokens - cachedTokens - batchInputTokens, model.input) +
    perMillion(cachedTokens, model.cachedInput) +
    perMillion(batchInputTokens, model.batchInput) +
    perMillion(outputTokens - batchOutputTokens, model.output) +
    perMillion(batchOutputTokens, model.batchOutput);

  return {
    currentCost: current,
    optimizedCost: optimized,
    cachingSavings: perMillion(cachedTokens, model.input - model.cachedInput),
    batchSavings:
      perMillion(batchInputTokens, model.input - model.batchInput) +
      perMillion(batchOutputTokens, model.output - model.batchOutput),
  };
}
export function getDowngradeModel(
  currentModel: ModelPricing,
  qualityRequirement: string,
) {
  const requiredQuality =
    qualityRequirement === "must-stay-frontier"
      ? 3
      : qualityRequirement === "good-enough"
        ? 2
        : 1;

  return MODEL_PRICING
    .filter(
      (model) =>
        model.quality >= requiredQuality &&
        model.quality <= currentModel.quality,
    )
    .sort((a, b) => a.input + a.output - (b.input + b.output))[0] 
    ?? currentModel;
}