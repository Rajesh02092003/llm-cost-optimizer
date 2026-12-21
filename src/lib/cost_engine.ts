import { invalidNumber } from "./workload-numbers";

export type ModelPricing = {
  id: string;
  name: string;
  tier: string;
  input: number;
  output: number;
  cachedInput: number | null;
  batchInput: number | null;
  batchOutput: number | null;
  quality: number;
  shortWrite?: number | null; // OpenAI 30 minutes, Claude 5 minutes
  cacheWrite12h?: number | null;
  cacheEligible: boolean;
  batchEligible: boolean;
  availability?: "Production" | "Preview";
  offPeakInput?: number | null;
  offPeakOutput?: number | null;
  offPeakCachedInput?: number | null;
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
  easyRequestShare?: string;
  cacheHitShare?: string;
  cacheHours?: string;
};

export const MODEL_PRICING: ModelPricing[] = [
  { id:"gpt-6.3-astra", name:"GPT-6.3 Astra", tier:"Flagship", input:8, output:40, cachedInput:0.4, batchInput:4, batchOutput:20, quality:3, shortWrite:10, cacheWrite12h:20, cacheEligible:true, batchEligible:true },
  { id:"gpt-6.2-sol", name:"GPT-6.2 Sol", tier:"Mid-tier", input:2, output:10, cachedInput:0.1, batchInput:1, batchOutput:5, quality:2, shortWrite:2.5, cacheWrite12h:5, cacheEligible:true, batchEligible:true },
  { id:"gpt-6-luna", name:"GPT-6 Luna", tier:"Smallest", input:0.1, output:0.5, cachedInput:0.01, batchInput:0.05, batchOutput:0.25, quality:1, shortWrite:0.125, cacheWrite12h:0.25, cacheEligible:true, batchEligible:true },

  { id:"claude-fable-5-2", name:"Claude Fable 5.2", tier:"Flagship", input:8, output:40, cachedInput:0.2, batchInput:4, batchOutput:20, quality:3, shortWrite:10, cacheEligible:true, batchEligible:true },
  { id:"claude-sonnet-5-5", name:"Claude Sonnet 5.5", tier:"Mid-tier", input:2, output:10, cachedInput:0.1, batchInput:1, batchOutput:5, quality:2, shortWrite:2.5, cacheEligible:true, batchEligible:true },
  { id:"claude-haiku-5-5", name:"Claude Haiku 5.5", tier:"Smallest", input:0.1, output:0.5, cachedInput:0.01, batchInput:0.05, batchOutput:0.25, quality:1, shortWrite:0.125, cacheEligible:true, batchEligible:true },

  { id:"gemini-4-carbon", name:"Gemini Carbon", availability:"Production", tier:"Flagship", input:4, output:20, cachedInput:0.2, batchInput:2, batchOutput:10, quality:3, cacheEligible:true, batchEligible:true },
  { id:"gemini-3.1-pro-preview", name:"Gemini 3.1 Pro", availability:"Preview", tier:"Frontier", input:2, output:12, cachedInput:0.2, batchInput:1, batchOutput:6, quality:3, cacheEligible:true, batchEligible:true },
  { id:"gemini-3.8-flash", name:"Gemini 3.8 Flash", tier:"Mid-tier", input:0.75, output:3.75, cachedInput:0.075, batchInput:0.375, batchOutput:1.875, quality:2, cacheEligible:true, batchEligible:true },
  { id:"gemini-3.6-flash", name:"Gemini 3.6 Flash", tier:"Mid-tier", input:0.75, output:3.75, cachedInput:0.075, batchInput:0.375, batchOutput:1.875, quality:2, cacheEligible:true, batchEligible:true },
  { id:"gemini-3.1-flash-lite", name:"Gemini 3.1 Flash-Lite", tier:"Smallest", input:0.25, output:1.5, cachedInput:0.025, batchInput:0.125, batchOutput:0.75, quality:1, cacheEligible:true, batchEligible:true },

  { id:"mistral-large-4-0", name:"Mistral Large 4", tier:"Flagship", input:0.7, output:2.1, cachedInput:0.07, batchInput:0.35, batchOutput:1.05, quality:3, cacheEligible:true, batchEligible:true },
  { id:"mistral-small-2603", name:"Mistral Small 4", tier:"Mid-tier", input:0.15, output:0.6, cachedInput:null, batchInput:0.075, batchOutput:0.3, quality:2, cacheEligible:false, batchEligible:true },
  { id:"ministral-3b-2512", name:"Ministral 3B", tier:"Smallest", input:0.1, output:0.1, cachedInput:null, batchInput:0.05, batchOutput:0.05, quality:1, cacheEligible:false, batchEligible:true },

  { id:"deepseek-v4-pro", name:"DeepSeek V4 Pro", tier:"Flagship", input:1.32, output:3.96, cachedInput:0.044, batchInput:null, batchOutput:null, quality:3, cacheEligible:true, batchEligible:false, offPeakInput:0.66, offPeakOutput:1.98, offPeakCachedInput:0.022 },
  { id:"deepseek-flash", name:"DeepSeek V4.1 Flash", tier:"Smallest", input:0.3, output:1.2, cachedInput:0.006, batchInput:null, batchOutput:null, quality:1, cacheEligible:true, batchEligible:false, offPeakInput:0.15, offPeakOutput:0.6, offPeakCachedInput:0.003 },

  { id:"openai/gpt-oss-120b", name:"GPT-OSS 120B", tier:"Flagship", input:0.33, output:0.71, cachedInput:0.17, batchInput:0.165, batchOutput:0.355, quality:3, cacheEligible:true, batchEligible:true },
  { id:"qwen/qwen3.8-27b", name:"Qwen 3.8 27B", tier:"Mid-tier", input:0.8, output:4, cachedInput:null, batchInput:null, batchOutput:null, quality:2, cacheEligible:false, batchEligible:false, availability:"Preview" },
  { id:"openai/gpt-oss-20b", name:"GPT-OSS 20B", tier:"Smallest", input:0.17, output:0.36, cachedInput:0.09, batchInput:0.085, batchOutput:0.18, quality:1, cacheEligible:true, batchEligible:true },
];

export function canonicalModelId(id: string) {
  if (id === "mistral-large-4") return "mistral-large-4-0";
  return id === "gemini-3.5-flash" ? "gemini-3.6-flash" : id;
}

const perMillion = (tokens:number, price:number) => tokens * price / 1_000_000;
const finite = (n:number) => Number.isFinite(n) && n >= 0;

export function getProvider(id:string):string {
  if (!MODEL_PRICING.some(m => m.id === id)) throw new Error("Unknown model ID.");
  if (id.startsWith("claude-")) return "anthropic";
  if (id.startsWith("gemini-")) return "google-gemini";
  if (id.startsWith("mistral-") || id.startsWith("ministral-")) return "mistral";
  if (id.startsWith("deepseek-")) return "deepseek";
  if (id.startsWith("openai/") || id.startsWith("qwen/")) return "groq";
  if (id.startsWith("gpt-6")) return "openai";
  throw new Error(`Unknown model provider for model ID: ${id}`);
}

export function getTaskMinimumQuality(taskType:string):number {
  taskType = taskType.toLowerCase();
  if (taskType === "classification" || taskType === "extraction") return 1;
  if (taskType === "code-generation" || taskType === "agentic") return 3;
  if (["chat", "summarization", "rag"].includes(taskType)) return 2;
  throw new Error("Unknown task type.");
}

export function getRequiredQuality(requirement:string, taskType:string):number {
  const preference = requirement === "must-stay-frontier" ? 3 :
    requirement === "good-enough" ? 2 :
    requirement === "cheapest-that-works" ? 1 : NaN;

  if (!Number.isFinite(preference)) {
    throw new Error("Unknown quality requirement.");
  }

  return Math.max(preference, getTaskMinimumQuality(taskType));
}

function validateWorkload(w:WorkloadInput) {
  if (invalidNumber(w)) throw new Error("Check decimal counts and percentages before estimating.");
  if ([w.inputTokens, w.outputTokens, w.repeatedPrefixShare, w.batchProcessingShare].some(value => !value?.trim())) {
    throw new Error("Enter token counts and shares, using zero where appropriate.");
  }
  const requests = Number(w.monthlyRequests);
  const input = Number(w.inputTokens);
  const output = Number(w.outputTokens);
  const cache = Number(w.repeatedPrefixShare);
  const batch = Number(w.batchProcessingShare);
  const route = Number(w.easyRequestShare ?? "0");

  const hit = Number(w.cacheHitShare || "0");
  const hours = Number(w.cacheHours || "0");
  if (!Number.isSafeInteger(hours) || hours < 0 || !Number.isSafeInteger(hours * input)) {
    throw new Error("Enter non-negative whole cache hours within safe token-hour limits.");
  }

  if (!Number.isSafeInteger(requests) || requests < 1) {
    throw new Error("Monthly requests must be a positive whole number.");
  }

  if (
    !Number.isSafeInteger(input) || input < 0 ||
    !Number.isSafeInteger(output) || output < 0
  ) {
    throw new Error("Token counts must be non-negative whole numbers.");
  }

  if (!Number.isSafeInteger(requests * (input + output))) {
    throw new Error("Monthly token volume exceeds safe integer precision.");
  }

  for (const [label,n] of [
    ["Repeated prefix",cache],
    ["Batch",batch],
    ["Cache hit",hit],
    ["Easy request",route],
  ] as const) {
    if (!finite(n) || n > 100) {
      throw new Error(`${label} share must be between 0 and 100.`);
    }
  }

  if (batch + route > 100) {
    throw new Error("Batch share plus easy-request share cannot exceed 100%.");
  }

  return {
    requests,
    inputTokens:requests*input,
    outputTokens:requests*output,
    cacheShare:cache/100,
    batchShare:batch/100,
    routeShare:route/100,
    hitShare:hit/100, hours,
  };
}

function standardCost(input:number, output:number, model:ModelPricing) {
  return perMillion(input,model.input) + perMillion(output,model.output);
}

const isPricedFlash = (id: string) => id === "gemini-3.8-flash" || id === "gemini-3.6-flash";

// Apply the per-request threshold to the average prompt, never monthly tokens.
export function promptRates(model: ModelPricing, tokens: number): ModelPricing {
  if (isPricedFlash(model.id) && !flashPromotionActive()) {
    return { ...model, input: 1.5, output: 7.5, cachedInput: 0.15, batchInput: 0.75, batchOutput: 3.75 };
  }
  if (model.id === "claude-haiku-5-5" && tokens > 100_000) {
    return { ...model, input: 0.5, output: 2.5, cachedInput: 0.05, batchInput: 0.25, batchOutput: 1.25, shortWrite: 0.625 };
  }
  if (model.id === "gemini-3.1-pro-preview" && tokens > 200_000) {
    return { ...model, input: 4, output: 18, cachedInput: 0.4, batchInput: 2, batchOutput: 9 };
  }
  if (tokens > 272_000) {
    const longRates: Record<string, number[]> = {
      "gpt-6.3-astra": [16, 60, 0.8, 20, 40],
      "gpt-6.2-sol": [4, 15, 0.2, 5, 10],
      "gpt-6-luna": [0.2, 0.75, 0.02, 0.25, 0.5],
    };
    const rates = longRates[model.id];
    if (rates) {
      const [input, output, cachedInput, shortWrite, cacheWrite12h] = rates;
      return { ...model, input, output, cachedInput, shortWrite, cacheWrite12h, batchInput: input / 2, batchOutput: output / 2 };
    }
  }
  return model;
}

function eligibleModels(current: ModelPricing, required: number, input: number, output: number) {
  const provider = getProvider(current.id);
  return MODEL_PRICING
    .filter(m => getProvider(m.id) === provider && m.quality >= required && !limitError(m, input, output))
    .map(m => promptRates(m.id === current.id ? current : m, input))
    .sort((a, b) => standardCost(input, output, a) - standardCost(input, output, b));
}

// Compatibility helper for standard prices only. Full recommendations use calculateWorkloadCost.
export function getDowngradeModel(
  current: ModelPricing, requirement: string, taskType = "chat", input = 1, output = 1
) {
  const required = getRequiredQuality(requirement, taskType);
  const best = eligibleModels(current, required, input, output)[0];
  const baseline = promptRates(current, input);
  if (!best) throw new Error("No feasible model for this quality and token mix.");
  if (baseline.quality < required || limitError(baseline, input, output)) return best;
  return standardCost(input, output, best) < standardCost(input, output, baseline) ? best : baseline;
}

type Limits = { context?: number; input?: number; output?: number };

// See PRICING_SOURCES.md. Missing bounds are unknown, not an unlimited allowance.
const limits: Record<string, Limits> = {
  "gpt-6.3-astra": { context: 1050000, input: 922000, output: 128000 },
  "gpt-6.2-sol": { context: 1050000, input: 922000, output: 128000 },
  "gpt-6-luna": { context: 1050000, output: 128000 },
  anthropic: { context: 1000000, output: 128000 },
  "gemini-4-carbon": { context: 1048576, output: 65536 },
  "google-gemini": { input: 1048576, output: 65536 },
  "mistral-large-4-0": { context: 1000000 },
  mistral: { context: 256000 },
  deepseek: { context: 1000000, output: 384000 },
  groq: { context: 131072, output: 65536 },
  "qwen/qwen3.8-27b": { context: 131072, output: 16384 },
};

export function limitError(model: ModelPricing, input: number, output: number) {
  const cap = limits[model.id] ?? limits[getProvider(model.id)];
  if (cap.output && output > cap.output) return model.name + " allows at most " + cap.output + " output tokens.";
  if (cap.input && input > cap.input) return model.name + " allows at most " + cap.input + " input tokens.";
  if (cap.context && input + output > cap.context) return model.name + " exceeds its " + cap.context + " token context window.";
}

const minimumPrefix: Record<string, number> = {
  openai: 1024, anthropic: 512, "google-gemini": 4096,
  groq: 1024, // Conservative upper bound of the provider's published 128–1024 range.
};

export function flashPromotionActive(date = new Date()) {
  return date.toISOString().slice(0, 10) < "2027-01-01";
}

function cachePlan(model: ModelPricing, workload: WorkloadInput, v: ReturnType<typeof validateWorkload>) {
  const provider = getProvider(model.id);
  const prefix = Math.floor(Number(workload.inputTokens) * Number(workload.repeatedPrefixShare) / 100);
  const minimum = minimumPrefix[provider];
  const empty = (note: string) => ({ note, gross: 0, write: 0, storage: 0, hits: 0 });
  if (!model.cacheEligible || model.cachedInput == null) return empty("No documented cached rate in this catalog.");
  if (minimum && prefix < minimum) return empty("Repeated prefix of " + prefix + " tokens is below the " + minimum + " token cache floor.");
  if (!prefix || !v.hitShare || v.requests < 2) return empty("No cache credit without a reusable prefix, multiple requests and an explicit hit estimate.");
  // Unknown floors require observed usage for the actual model, never extrapolate to another.
  if (!minimum && model.id !== workload.model) return empty("Cache minimum unknown. No observed hits for this alternative.");
  const hits = Math.min(v.hitShare, 1 - 1 / v.requests);
  const tokens = prefix * v.requests;
  const gross = perMillion(tokens * hits, model.input - model.cachedInput);
  const write = perMillion(tokens * (1 - hits), Math.max(0, (model.shortWrite ?? model.input) - model.input));
  // Carbon supports implicit caching only, with no explicit storage charge.
  const implicitOnly = model.id === "gemini-4-carbon";
  const storage = provider === "google-gemini" && !implicitOnly ? perMillion(prefix * v.hours,
    model.id === "gemini-3.1-pro-preview" ? 4.5 :
    isPricedFlash(model.id) && flashPromotionActive() ? 0.5 : 1) : 0;
  const note = !minimum ? "Minimum unpublished here. Use only confirmed same-model hits." :
    provider === "groq" ? "Conservative 1,024-token floor. No batch stacking." :
    provider === "google-gemini" ? (v.hours && !implicitOnly ? "Explicit cache storage included." : "Implicit caching only, no storage fee.") :
    "Misses include the short-lived cache write premium.";
  return { gross, write, storage, hits, note };
}

function evaluate(model: ModelPricing, workload: WorkloadInput, v: ReturnType<typeof validateWorkload>, models: ModelPricing[]) {
  const standard = standardCost(v.inputTokens, v.outputTokens, model);
  const batch = model.batchEligible && model.batchInput != null && model.batchOutput != null
    ? perMillion(v.inputTokens, model.batchInput) + perMillion(v.outputTokens, model.batchOutput)
    : standard;
  // A split is meaningful only when the remainder stays on the original model.
  const small = model.id === workload.model ? models.find(m => m.quality === 1 && m.id !== model.id) : undefined;
  const routed = small ? standardCost(v.inputTokens, v.outputTokens, small) : standard;
  const cache = cachePlan(model, workload, v);

  function allocate(batchShare: number, routeShare: number, useCache: boolean) {
    const remaining = Math.max(0, 1 - batchShare - routeShare);
    const cacheShare = useCache && cache.gross > 0 && remaining * v.requests > 1 ? remaining : 0;
    // Reserve at least one cold write even after assigning the other paths.
    const hitShare = cacheShare ? Math.min(cache.hits, 1 - 1 / (cacheShare * v.requests)) : 0;
    const batchSavings = (standard - batch) * batchShare;
    const routingSavings = (standard - routed) * routeShare;
    const writePremium = cacheShare * cache.write * (1 - hitShare) / (1 - cache.hits);
    const storage = cacheShare ? cache.storage : 0;
    const cachingSavings = cacheShare ? cache.gross * cacheShare * hitShare / cache.hits - writePremium - storage : 0;
    const cost = standard - batchSavings - routingSavings - cachingSavings;
    return { model, standard, cost, batchSavings, routingSavings, cachingSavings,
      batchShare, routeShare, cacheShare, storage, writePremium,
      hitShare, routingModel: routeShare && small ? small : model };
  }

  // Savings are piecewise linear. Check the rectangle corners and where
  // the one-cold-write cap starts binding along each edge.
  const b = batch < standard ? v.batchShare : 0;
  const r = routed < standard ? v.routeShare : 0;
  const boundary = 1 - 1 / (v.requests * (1 - cache.hits));
  const plans = [allocate(b, r, false)];
  for (const x of [0, b]) {
    for (const y of [0, r]) plans.push(allocate(x, y, true));
    if (boundary >= x && boundary - x <= r) plans.push(allocate(x, boundary - x, true));
  }
  for (const y of [0, r]) {
    if (boundary >= y && boundary - y <= b) plans.push(allocate(boundary - y, y, true));
  }
  const selected = plans.reduce((a, b) => b.cost < a.cost ? b : a);
  return { ...selected, cacheWriteNote: cache.note + (cache.gross && !selected.cacheShare ? " Caching did not lower the selected cost." : "") };
}

export function calculateWorkloadCost(workload: WorkloadInput, currentModel: ModelPricing) {
  const v = validateWorkload(workload);
  if (workload.model !== currentModel.id || getProvider(currentModel.id) !== workload.provider.toLowerCase()) {
    throw new Error("Model and provider must match the selected catalog entry.");
  }
  const input = Number(workload.inputTokens);
  const output = Number(workload.outputTokens);
  const invalid = limitError(currentModel, input, output);
  if (invalid) throw new Error(invalid);
  const current = promptRates(currentModel, input);
  const currentCost = standardCost(v.inputTokens, v.outputTokens, current);
  const requiredQuality = getRequiredQuality(workload.qualityRequirement, workload.taskType);
  const models = eligibleModels(current, requiredQuality, input, output);
  const options = models.map(model => evaluate(model, workload, v, models))
    // Avoid recommending a switch between identically priced Flash versions.
    .sort((a, b) => a.cost - b.cost || a.standard - b.standard ||
      (isPricedFlash(current.id) ? Number(b.model.id === current.id) - Number(a.model.id === current.id) : 0))
    .slice(0, 3);
  if (!options.length) throw new Error("No same-provider model meets both quality and token limits.");
  const best = options[0];
  // Unit comparisons only. Neither changes the selected plan or assumes user traffic.
  const pair = cachePlan(best.model, workload, {
    ...v, requests: 2, hitShare: 0.5, hours: 0,
  });
  const small = models.find(m => m.quality === 1 && m.id !== current.id);
  // Isolate the requested split against current list cost, even if a full switch wins.
  const split = small && current.quality >= requiredQuality && v.routeShare > 0
    ? (currentCost - standardCost(v.inputTokens, v.outputTokens, small)) * v.routeShare : 0;
  const routingScenario = small && split > 0
    ? { destination: small.name, savings: split, cost: currentCost - split } : null;
  const illustrative = {
    cachePair: v.requests * (1 - best.batchShare - best.routeShare) >= 2 && minimumPrefix[getProvider(best.model.id)]
      ? Math.max(0, pair.gross - pair.write) : 0,
    routeOne: small && current.quality >= requiredQuality && v.requests * (1 - v.batchShare) >= 1
      ? Math.max(0, standardCost(input, output, current) - standardCost(input, output, small)) : 0,
  };
  const optimizedCost = best.cost;
  if (![currentCost, ...options.flatMap(o => [o.standard, o.cost])].every(price =>
    Number.isSafeInteger(Math.round(price * 1200)))) {
    throw new Error("Annualized workload exceeds safe cent precision.");
  }
  const downgradeSavings = currentCost - best.standard;
  const afterDowngrade = best.standard;
  const afterBatch = afterDowngrade - best.batchSavings;
  const afterRouting = afterBatch - best.routingSavings;
  const qualityWarning = current.quality < requiredQuality
    ? "Current model is below tier " + requiredQuality + ". The estimate includes the required model change."
    : undefined;
  return {
    ...best, illustrative, routingScenario, currentCost, optimizedCost, downgradeModel: best.model, downgradeSavings,
    requiredQuality, qualityWarning, options,
    committedCapacity: calculateCommittedCapacity(best.standard),
    deepSeekOffPeak: calculateDeepSeekScenario(workload, best.model),
    waterfall: { afterDowngrade, afterBatch, afterRouting, optimizedCost },
  };
}

export function totals(rows: ReturnType<typeof calculateWorkloadCost>[]) {
  const currentTotal = rows.reduce((s, r) => s + r.currentCost, 0);
  const optimizedTotal = rows.reduce((s, r) => s + r.optimizedCost, 0);
  const monthlySavings = currentTotal - optimizedTotal;
  const annualSavings = monthlySavings * 12;
  if ([currentTotal, optimizedTotal, annualSavings].some(n => !Number.isSafeInteger(Math.round(n * 100)))) {
    throw new Error("Combined costs exceed safe cent precision. Split the workload.");
  }
  return { currentTotal, optimizedTotal, monthlySavings, annualSavings, committed: calculateCommittedCapacity(rows.reduce((sum, row) => sum + row.standard, 0)) };
}

export function calculateRoutingSavings(
  workload:WorkloadInput,
  currentModel:ModelPricing,
  easyRequestShare:number
) {
  const result = calculateWorkloadCost(
    {
      ...workload,
      easyRequestShare:String(easyRequestShare),
    },
    currentModel
  );

  return {
    routingModel:result.routingModel,
    easyRequestShare,
    appliedShare: result.routeShare * 100,
    routingSavings:result.routingSavings,
  };
}

export function calculateCommittedCapacity(
  standardCost:number,
  discountRate=20
) {
  if (
    !finite(standardCost) ||
    !finite(discountRate) ||
    discountRate > 100
  ) {
    throw new Error("Invalid committed-capacity values.");
  }

  const savings = standardCost * discountRate / 100;

  return {
    discountRate,
    committedCapacityCost:standardCost-savings,
    committedCapacitySavings:savings,
  };
}

export function calculateDeepSeekScenario(
  workload:WorkloadInput,
  model:ModelPricing
) {
  if (
    !model.id.startsWith("deepseek-") ||
    model.offPeakInput == null ||
    model.offPeakOutput == null
  ) {
    return null;
  }

  const v = validateWorkload(workload);
  const cache = cachePlan(model, workload, v);
  const prefixShare = Number(workload.inputTokens) > 0
    ? Math.floor(Number(workload.inputTokens) * Number(workload.repeatedPrefixShare) / 100) / Number(workload.inputTokens) * cache.hits : 0;
  const cachedPrice = model.offPeakCachedInput ?? model.offPeakInput;

  const offPeakCost =
    perMillion(
      v.inputTokens*(1-prefixShare),
      model.offPeakInput
    ) +
    perMillion(
      v.inputTokens*prefixShare,
      cachedPrice
    ) +
    perMillion(
      v.outputTokens,
      model.offPeakOutput
    );

  const peakCost =
    perMillion(
      v.inputTokens*(1-prefixShare),
      model.input
    ) +
    perMillion(
      v.inputTokens*prefixShare,
      model.cachedInput ?? model.input
    ) +
    perMillion(
      v.outputTokens,
      model.output
    );

  return {
    peakCost,
    offPeakCost,
    savings:Math.max(0,peakCost-offPeakCost),
  };
}
