import { describe, it, expect } from "vitest";
import { invalidNumber } from "./workload-numbers";
import {
  MODEL_PRICING,
  getProvider,
  promptRates,
  totals,
  flashPromotionActive,
  canonicalModelId,
  type WorkloadInput,
  calculateWorkloadCost,
  calculateRoutingSavings,
  calculateCommittedCapacity,
  getDowngradeModel,
} from "./cost_engine";

const workload = {
  provider: "OpenAI",
  model: "gpt-6.3-astra",
  monthlyRequests: "10000",
  inputTokens: "1000",
  outputTokens: "500",
  taskType: "Chat",
  qualityRequirement: "good-enough",
  repeatedPrefixShare: "30",
  batchProcessingShare: "20",
};

describe("Cost Engine", () => {
  it.each([
    ["inputTokens", "0x100"], ["outputTokens", "0b11"], ["monthlyRequests", "1e3"],
    ["repeatedPrefixShare", "0o10"], ["batchProcessingShare", " 5 "],
    ["cacheHitShare", "0x10"], ["easyRequestShare", "0b1"], ["cacheHours", "1.5"],
  ])("rejects hidden or non-decimal %s before estimating", (key, value) => {
    const row = { ...workload, [key]: value };
    expect(invalidNumber(row, true)).toBe(key);
    expect(() => calculateWorkloadCost(row, MODEL_PRICING[0])).toThrow();
  });

  it("allows missing draft counts only until estimation and accepts zero and decimal shares", () => {
    const row = { ...workload, inputTokens: "", batchProcessingShare: "12.5", repeatedPrefixShare: ".5" };
    expect(invalidNumber(row, true)).toBeUndefined();
    expect(() => calculateWorkloadCost(row, MODEL_PRICING[0])).toThrow();
    expect(calculateWorkloadCost({ ...row, inputTokens: "0" }, MODEL_PRICING[0]).currentCost).toBe(200);
  });

  it("separates a monthly split from the winning full switch", () => {
    const result = calculateWorkloadCost({ ...workload, taskType: "classification",
      qualityRequirement: "cheapest-that-works", easyRequestShare: "25" }, MODEL_PRICING[0]);
    // List cost $280, smallest $3.50. Split uses a quarter of the difference.
    expect(result.routingScenario).toEqual({ destination: "GPT-6 Luna", savings: 69.125, cost: 210.875 });
    expect(result.routingSavings).toBe(0);
    expect(result.optimizedCost).toBeCloseTo(3.15);
    expect(calculateWorkloadCost({ ...workload, easyRequestShare: "25" }, MODEL_PRICING[0]).routingScenario).toBeNull();
  });

  it("treats cleared assumptions as zero and rejects overlapping traffic", () => {
    const cleared = { ...workload, cacheHitShare: "", easyRequestShare: "", cacheHours: "" };
    expect(calculateWorkloadCost(cleared, MODEL_PRICING[0])).toEqual(calculateWorkloadCost(workload, MODEL_PRICING[0]));
    expect(() => calculateWorkloadCost({ ...cleared, easyRequestShare: "81" }, MODEL_PRICING[0])).toThrow(/cannot exceed/);
  });

  it("calculates monthly cost", () => {
    const model = MODEL_PRICING.find(
      (m) => m.id === "gpt-6.3-astra",
    )!;

    const result = calculateWorkloadCost(workload, model);

    expect(result.currentCost).toBeGreaterThan(0);
    expect(result.optimizedCost).toBeGreaterThanOrEqual(0);
  });

  it("selects a model meeting quality requirement", () => {
    const model = MODEL_PRICING.find(
      (m) => m.id === "gpt-6.3-astra",
    )!;

    const result = getDowngradeModel(model, "good-enough");

    expect(result.quality).toBeGreaterThanOrEqual(2);
  });

  it("calculates routing savings", () => {
    const model = MODEL_PRICING.find(
      (m) => m.id === "gpt-6.3-astra",
    )!;

    const result = calculateRoutingSavings(workload, model, 30);

    expect(result.routingSavings).toBeGreaterThanOrEqual(0);
  });

  it("calculates committed capacity discount", () => {
    const result = calculateCommittedCapacity(100);

    expect(result.committedCapacityCost).toBe(80);
    expect(result.committedCapacitySavings).toBe(20);
  });
});
const lookup = (id: string) => MODEL_PRICING.find(m => m.id === id)!;
function estimate(id = workload.model, overrides: Partial<WorkloadInput> = {}) {
  return calculateWorkloadCost({
    ...workload, provider: getProvider(id), model: id, ...overrides,
  }, lookup(id));
}

describe("Google Gemini catalog", () => {
  const carbon = "gemini-4-carbon";
  const pro = "gemini-3.1-pro-preview";
  const frontier = { qualityRequirement: "must-stay-frontier", batchProcessingShare: "0" };

  it("preserves the current Flash version on a tie and prices 3.8 independently", () => {
    const flash = "gemini-3.8-flash";
    const factor = flashPromotionActive() ? 1 : 2;
    expect(promptRates(lookup(flash), 1000)).toMatchObject({
      input: 0.75 * factor, output: 3.75 * factor, cachedInput: 0.075 * factor,
      batchInput: 0.375 * factor, batchOutput: 1.875 * factor,
    });
    for (const id of [flash, "gemini-3.6-flash"]) {
      const result = estimate(id, { batchProcessingShare: "100" });
      expect(result.model.id).toBe(id);
      expect(result.currentCost).toBeCloseTo(26.25 * factor);
      expect(result.optimizedCost).toBeCloseTo(13.125 * factor);
    }
    const cached = estimate(flash, { inputTokens: "10000", outputTokens: "0", batchProcessingShare: "0",
      repeatedPrefixShare: "100", cacheHitShare: "50", cacheHours: "10" });
    expect(cached.storage).toBeCloseTo(0.05 * factor);
    expect(() => estimate(flash, { inputTokens: "1048577" })).toThrow(/1048576/);
    expect(() => estimate(flash, { outputTokens: "65537" })).toThrow(/65536/);
  });

  it.each([
    [200000, 2, 12, 0.2, 1, 6],
    [200001, 4, 18, 0.4, 2, 9],
  ])("prices all Pro tokens at the correct rate for %i prompt tokens", (tokens, input, output, cachedInput, batchInput, batchOutput) => {
    const fields = { ...frontier, monthlyRequests: "100", inputTokens: String(tokens), outputTokens: "1000" };
    const result = estimate(pro, { ...fields, batchProcessingShare: "100" });
    expect(result.currentCost).toBeCloseTo((tokens * input + 1000 * output) / 10000, 8);
    const option = result.options.find(o => o.model.id === pro)!;
    expect(option.model).toMatchObject({ input, output, cachedInput, batchInput, batchOutput });
    expect(option.cost).toBeCloseTo((tokens * batchInput + 1000 * batchOutput) / 10000, 8);
    const hit = estimate(pro, { ...fields, repeatedPrefixShare: "100", cacheHitShare: "50" });
    expect(hit.options.find(o => o.model.id === pro)?.cachingSavings)
      .toBeCloseTo(tokens * 0.5 * (input - cachedInput) / 10000, 8);
  });

  it("keeps Carbon cache hits outside the batch allocation", () => {
    const fields = { ...frontier, monthlyRequests: "1000", inputTokens: "10000", outputTokens: "1000",
      repeatedPrefixShare: "100", cacheHitShare: "50" };
    const option = (batchProcessingShare: string) => estimate(carbon, { ...fields, batchProcessingShare })
      .options.find(o => o.model.id === carbon)!;
    // Batch: 5M × $2 + 0.5M × $10. Standard: 2.5M × $4 + 2.5M × $0.20 + 0.5M × $20.
    expect(option("50")).toMatchObject({ standard: 60, batchShare: 0.5, cacheShare: 0.5,
      batchSavings: 15, cachingSavings: 9.5, cost: 35.5 });
    expect(option("100")).toMatchObject({ batchShare: 1, cacheShare: 0, cachingSavings: 0, cost: 30 });
  });

  it("prices Carbon at flat standard and batch rates while preserving Pro Preview", () => {
    expect(lookup(carbon)).toMatchObject({ tier: "Flagship", availability: "Production", quality: 3 });
    const r = estimate(carbon, { ...frontier, batchProcessingShare: "100" });
    expect(r.currentCost).toBeCloseTo(140);
    expect(r.options.find(o => o.model.id === carbon)).toMatchObject({
      standard: 140, cost: 70, batchSavings: 70, model: { batchInput: 2, batchOutput: 10 },
    });
    expect(estimate(pro, frontier).currentCost).toBeCloseTo(80);
    expect(promptRates(lookup(carbon), 200001)).toMatchObject({ input: 4, output: 20, cachedInput: 0.2 });
    expect(promptRates(lookup(pro), 200001)).toMatchObject({ input: 4, output: 18, cachedInput: 0.4 });
  });

  it("enforces the unified Carbon window and synchronous output cap", () => {
    const fields = { ...frontier, inputTokens: "983040", outputTokens: "65536" };
    expect(estimate(carbon, fields).options.some(o => o.model.id === carbon)).toBe(true);
    expect(() => estimate(carbon, { ...fields, inputTokens: "983041" })).toThrow(/1048576/);
    expect(() => estimate(carbon, { ...frontier, outputTokens: "65537" })).toThrow(/65536/);
    expect(estimate(pro, { ...fields, inputTokens: "983041" }).options.some(o => o.model.id === carbon)).toBe(false);
  });

  it("uses the Carbon implicit cache floor without charging explicit storage", () => {
    const option = (inputTokens: string) => estimate(carbon, {
      ...frontier, inputTokens, outputTokens: "0", repeatedPrefixShare: "100",
      cacheHitShare: "50", cacheHours: "200",
    }).options.find(o => o.model.id === carbon)!;
    expect(option("4095").cachingSavings).toBe(0);
    const eligible = option("4096");
    expect(eligible.storage).toBe(0);
    expect(eligible.cachingSavings).toBeCloseTo(40.96 * 0.5 * (4 - 0.2));
    expect(eligible.cacheWriteNote).toContain("Implicit caching only");
  });

  it("keeps stable Flash and Flash-Lite prices separate from Carbon", () => {
    const factor = flashPromotionActive() ? 1 : 2;
    expect(promptRates(lookup("gemini-3.6-flash"), 1000)).toMatchObject({
      input: 0.75 * factor, output: 3.75 * factor, cachedInput: 0.075 * factor,
      batchInput: 0.375 * factor, batchOutput: 1.875 * factor,
    });
    expect(lookup("gemini-3.1-flash-lite")).toMatchObject({
      input: 0.25, output: 1.5, cachedInput: 0.025, batchInput: 0.125, batchOutput: 0.75,
    });
  });
});

describe("Groq batch eligibility", () => {
  const qwen = "qwen/qwen3.8-27b";

  it("prices Qwen at standard rates even with all requests delayable", () => {
    expect(lookup(qwen)).toMatchObject({
      input: 0.8, output: 4, batchEligible: false, batchInput: null, batchOutput: null,
    });
    // 10M input and 5M output tokens at $0.80 and $4 per million.
    const result = estimate(qwen, { batchProcessingShare: "100" });
    expect(result.currentCost).toBeCloseTo(28);
    expect(result.options.find(o => o.model.id === qwen)).toMatchObject({
      standard: 28, cost: 28, batchShare: 0, batchSavings: 0,
    });
  });

  it.each([
    ["openai/gpt-oss-120b", 6.85],
    ["openai/gpt-oss-20b", 3.50],
  ] as const)("retains the 50% batch discount for %s", (id, standard) => {
    const result = estimate(qwen, {
      taskType: "classification", qualityRequirement: "cheapest-that-works", batchProcessingShare: "100",
    });
    const option = result.options.find(o => o.model.id === id)!;
    expect(option.standard).toBeCloseTo(standard);
    expect(option.batchShare).toBe(1);
    expect(option.batchSavings).toBeCloseTo(standard / 2);
    expect(option.cost).toBeCloseTo(standard / 2);
  });
});

describe("Optimization scenarios", () => {
  it("reconciles the audited workload without below-tier routing or short-prefix caching", () => {
    const r = estimate(undefined, { easyRequestShare: "30" });
    expect(r.currentCost).toBe(280);
    expect(r.downgradeSavings).toBe(210);
    expect(r.batchSavings).toBe(7);
    expect(r.routingSavings).toBe(0);
    expect(r.cachingSavings).toBe(0);
    expect(r.optimizedCost).toBeCloseTo(63);
    expect(r.committedCapacity.committedCapacityCost).toBeCloseTo(56);
  });

  it.each([
    { monthlyRequests: "0" }, { monthlyRequests: "1.2" }, { inputTokens: "" },
    { outputTokens: "-1" }, { batchProcessingShare: "100", easyRequestShare: "1" },
    { repeatedPrefixShare: "101" }, { easyRequestShare: "-1" },
    { provider: "groq" }, { model: "gpt-6-fake" }, { taskType: "unknown" },
    { qualityRequirement: "unknown" },
  ])("rejects invalid input %o", fields => {
    expect(() => estimate(undefined, fields)).toThrow();
  });

  it("rejects unknown IDs even with a valid prefix", () => {
    expect(() => getProvider("gpt-6-fake")).toThrow();
  });

  it("keeps precision at one request and zero usage", () => {
    expect(estimate(undefined, { monthlyRequests: "1", inputTokens: "0", outputTokens: "1" }).currentCost).toBeCloseTo(0.00004, 10);
    expect(estimate(undefined, { inputTokens: "0", outputTokens: "0" }).optimizedCost).toBe(0);
  });

  it.each([
    ["0", "0", "0", 70], ["100", "0", "0", 70],
    ["100", "100", "0", 35], ["100", "0", "100", 70],
    ["100", "50", "50", 52.5],
  ] as const)("cache %s, batch %s, easy %s", (repeatedPrefixShare, batchProcessingShare, easyRequestShare, total) => {
    expect(estimate(undefined, { repeatedPrefixShare, batchProcessingShare, easyRequestShare }).optimizedCost).toBeCloseTo(total);
  });

  it("retains cache potential when batch and routing cannot help", () => {
    const r = estimate("deepseek-flash", { taskType: "classification", qualityRequirement: "cheapest-that-works", easyRequestShare: "80", repeatedPrefixShare: "100" });
    expect(r.cachingSavings).toBe(0);
    const measured = estimate("deepseek-flash", { taskType: "classification", qualityRequirement: "cheapest-that-works", easyRequestShare: "80", repeatedPrefixShare: "100", cacheHitShare: "90" });
    expect(measured.cachingSavings).toBeCloseTo(2.94 * 0.9);
    expect(r.batchSavings + r.routingSavings).toBe(0);
  });

  it("excludes missing or unfavorable prices", () => {
    const model = lookup("gpt-6.3-astra");
    for (const price of [null, 100]) {
      const r = calculateWorkloadCost({ ...workload, qualityRequirement: "must-stay-frontier" },
        { ...model, cachedInput: price, batchInput: price, batchOutput: price });
      expect(r.optimizedCost).toBe(r.currentCost);
    }
    expect(estimate("mistral-small-2603", { batchProcessingShare: "0" }).optimizedCost).toBeCloseTo(4.5);
  });

  it("keeps DeepSeek off-peak separate with cache hit and miss rates", () => {
    const r = estimate("deepseek-v4-pro", { repeatedPrefixShare: "50" });
    expect(r.optimizedCost).toBe(33);
    expect(r.deepSeekOffPeak?.peakCost).toBe(33);
    expect(r.deepSeekOffPeak?.offPeakCost).toBe(16.5);
    expect(r.deepSeekOffPeak?.savings).toBe(16.5);
    const observed = estimate("deepseek-v4-pro", { repeatedPrefixShare: "100", cacheHitShare: "50" });
    expect(observed.optimizedCost).toBeCloseTo(26.62);
    expect(observed.deepSeekOffPeak?.peakCost).toBeCloseTo(26.62);
    expect(observed.deepSeekOffPeak?.offPeakCost).toBeCloseTo(13.31);
    expect(observed.deepSeekOffPeak?.savings).toBeCloseTo(13.31);
  });

  it.each(["code-generation", "agentic", "chat"])("honors frontier restrictions for %s", taskType => {
    const r = estimate(undefined, { taskType, qualityRequirement: taskType === "chat" ? "must-stay-frontier" : "cheapest-that-works", easyRequestShare: "80" });
    expect(r.routingSavings + r.downgradeSavings).toBe(0);
    expect(r.options.map(o => o.model.quality)).toEqual([3]);
  });

  it("warns below the floor and ranks only eligible alternatives", () => {
    const r = estimate("gpt-6-luna");
    expect(r.qualityWarning).toBeTruthy();
    expect(r.options.map(o => o.model.quality)).toEqual([2, 3]);
    expect(r.downgradeSavings).toBe(-66.5);
    expect(r.standard).toBe(70);
  });

  it("finds cheaper higher-tier Groq and compares all eligible prices", () => {
    expect(estimate("qwen/qwen3.8-27b").downgradeModel.id).toBe("openai/gpt-oss-120b");
    const r = estimate("qwen/qwen3.8-27b", { taskType: "classification", qualityRequirement: "cheapest-that-works" });
    expect(r.options.map(o => o.model.quality)).toEqual([1, 3, 2]);
  });

  it.each([
    ["claude-haiku-5-5", 100000, 0.1, 0.5],
    ["gemini-3.1-pro-preview", 200000, 2, 4],
    ["gpt-6.3-astra", 272000, 8, 16],
  ] as const)("prices %s by prompt length", (id, threshold, low, high) => {
    expect(promptRates(lookup(id), threshold).input).toBe(low);
    const r = estimate(id, { inputTokens: String(threshold + 1), outputTokens: "0", monthlyRequests: "1000000" });
    expect(r.currentCost).toBeCloseTo((threshold + 1) * high);
  });

  it("reconciles all catalog entries and maps all providers", () => {
    expect(new Set(MODEL_PRICING.map(m => m.id)).size).toBe(MODEL_PRICING.length);
    expect(new Set(MODEL_PRICING.map(m => getProvider(m.id)))).toEqual(new Set(["openai", "anthropic", "groq", "deepseek", "mistral", "google-gemini"]));
    for (const model of MODEL_PRICING) {
      const r = estimate(model.id, { easyRequestShare: "27.5" });
      expect(r.optimizedCost).toBeGreaterThanOrEqual(0);
      expect(r.currentCost - r.optimizedCost).toBeCloseTo(r.downgradeSavings + r.batchSavings + r.routingSavings + r.cachingSavings, 9);
    }
  });
});

it("migrates the deprecated Flash alias and prices standard, batch and cache traffic", () => {
  const id = canonicalModelId("gemini-3.5-flash");
  expect(id).toBe("gemini-3.6-flash");
  const r = estimate(id, { inputTokens: "1000", outputTokens: "0", repeatedPrefixShare: "100" });
  const factor = flashPromotionActive() ? 1 : 2;
  expect(r.currentCost).toBeCloseTo(7.5 * factor);
  expect(r.batchSavings).toBeCloseTo(0.75 * factor);
  expect(r.cachingSavings).toBe(0);
  expect(r.optimizedCost).toBeCloseTo(6.75 * factor);
});

it("uses documented Mistral batch rates without assuming cache support", () => {
  const r = estimate(canonicalModelId("mistral-large-4"), { batchProcessingShare: "100" });
  expect(r.downgradeModel.id).toBe("mistral-small-2603");
  expect(r.batchSavings).toBeCloseTo(2.25);
  expect(r.optimizedCost).toBeCloseTo(2.25);
  expect(estimate("ministral-3b-2512").cachingSavings).toBe(0);
});

describe("Verified feasibility and cost comparisons", () => {
  const reused = {
    repeatedPrefixShare: "100", cacheHitShare: "90", inputTokens: "10000",
    outputTokens: "0", batchProcessingShare: "0",
  };
  it("rejects cache credit on the 300-token OpenAI example even with expected hits", () => {
    expect(estimate(undefined, { cacheHitShare: "99" }).cachingSavings).toBe(0);
  });

  it.each([
    ["gpt-6.2-sol", 1024], ["claude-sonnet-5-5", 512],
    ["gemini-3.6-flash", 4096], ["openai/gpt-oss-120b", 1024],
  ] as const)("checks the conservative prefix floor for %s", (id, floor) => {
    expect(estimate(id, { ...reused, inputTokens: String(floor - 1) }).cachingSavings).toBe(0);
    expect(estimate(id, { ...reused, inputTokens: String(floor) }).cachingSavings).toBeGreaterThan(0);
  });

  it("charges only incremental write premiums on misses", () => {
    const r = estimate(undefined, reused);
    expect(r.writePremium).toBeCloseTo(5);
    expect(r.cachingSavings).toBeCloseTo(166);
    expect(r.optimizedCost).toBeCloseTo(34);
    expect(estimate(undefined, { ...reused, cacheHitShare: "1" }).cachingSavings).toBe(0);
    expect(estimate(undefined, { ...reused, monthlyRequests: "1" }).cachingSavings).toBe(0);
  });

  it("deducts explicit Gemini storage and declines uneconomic storage", () => {
    const r = estimate("gemini-3.1-pro-preview", { ...reused, qualityRequirement: "must-stay-frontier", cacheHours: "10" });
    expect(r.storage).toBeCloseTo(0.45);
    expect(r.optimizedCost).toBeCloseTo(38.45);
    expect(estimate("gemini-3.6-flash", { ...reused, cacheHours: "50000" }).storage).toBe(0);
  });

  it("uses no hits without evidence even for a long prefix", () => {
    expect(estimate(undefined, { ...reused, cacheHitShare: "" }).cachingSavings).toBe(0);
  });

  it("blocks all tier-one routes for a tier-two chat workload", () => {
    const r = estimate(undefined, { ...reused, easyRequestShare: "100" });
    expect(r.routingSavings).toBe(0);
    expect(r.routingModel.quality).toBeGreaterThanOrEqual(2);
  });

  it("prices a permitted split on the original model for tier-one classification", () => {
    const r = estimate(undefined, { easyRequestShare: "30", taskType: "classification", qualityRequirement: "cheapest-that-works" });
    const original = r.options.find(x => x.model.id === workload.model)!;
    expect(original.routingModel.quality).toBe(1);
    expect(original.routingSavings).toBeCloseTo(82.95);
    expect(original.routeShare + original.batchShare).toBe(0.5);
    expect(r.optimizedCost).toBeCloseTo(3.15);
  });

  it("compares Mistral configurations before recommending the cheapest", () => {
    const r = estimate("mistral-large-4-0", { ...reused, cacheHitShare: "99" });
    expect(r.model.id).toBe("mistral-large-4-0");
    expect(r.optimizedCost).toBeCloseTo(7.63);
    expect(r.options[1].cost).toBeCloseTo(15);
    expect(estimate("mistral-large-4-0", { ...reused, cacheHitShare: "" }).optimizedCost).toBe(15);
  });

  it("never forces batch over better caching, including at 100%", () => {
    const costs = ["0", "25", "50", "100"].map(batchProcessingShare =>
      estimate(undefined, { ...reused, batchProcessingShare }).optimizedCost);
    costs.forEach(cost => expect(cost).toBeCloseTo(34));
  });

  it("reserves cold writes and never credits the same batch or routed tokens twice", () => {
    const r = estimate(undefined, { ...reused, outputTokens: "10000", cacheHitShare: "100", batchProcessingShare: "50" });
    expect(r.batchShare).toBe(0.5);
    expect(r.cacheShare).toBe(0.5);
    expect(r.hitShare).toBeCloseTo(4999 / 5000);
    expect(r.batchSavings).toBeCloseTo(300);
    expect(r.cachingSavings).toBeCloseTo(94.976);
    expect(r.waterfall.afterRouting - r.cachingSavings).toBeCloseTo(r.optimizedCost);
  });

  it("filters Qwen for 50k output and rejects an over-limit current model", () => {
    const fields = { taskType: "classification", qualityRequirement: "cheapest-that-works", outputTokens: "50000" };
    expect(estimate("openai/gpt-oss-120b", fields).options.map(o => o.model.id)).not.toContain("qwen/qwen3.8-27b");
    expect(() => estimate("qwen/qwen3.8-27b", fields)).toThrow(/16384/);
    expect(() => estimate("qwen/qwen3.8-27b", { outputTokens: "16384" })).not.toThrow();
  });

  it("enforces combined context even with valid output size", () => {
    expect(() => estimate("openai/gpt-oss-20b", { inputTokens: "131072", outputTokens: "1" })).toThrow(/context/);
    expect(() => estimate("openai/gpt-oss-20b", { inputTokens: "131072", outputTokens: "0" })).not.toThrow();
  });

  it("uses the recommended model to price a below-floor workload", () => {
    const r = estimate("qwen/qwen3.8-27b", { taskType: "agentic" });
    expect(r.model.id).toBe("openai/gpt-oss-120b");
    expect(r.standard).toBeCloseTo(6.85);
    expect(r.optimizedCost).toBeCloseTo(6.165);
    expect(r.options[0].cost).toBe(r.optimizedCost);
  });

  it("reconciles combined annual savings without commitment or off-peak credits", () => {
    const t = totals([estimate(undefined, { easyRequestShare: "30" }), estimate("deepseek-v4-pro", { repeatedPrefixShare: "50" })]);
    expect(t.currentTotal).toBe(313);
    expect(t.optimizedTotal).toBe(96);
    expect(t.monthlySavings).toBe(217);
    expect(t.annualSavings).toBe(2604);
    expect(t.committed.committedCapacityCost).toBeCloseTo(82.4);
  });

  it("reports a required cost increase rather than zero savings", () => {
    const r = estimate("gpt-6-luna");
    expect(totals([r]).monthlySavings).toBeCloseTo(-59.5);
  });

  it.each([{ monthlyRequests: "9007199254740991" }, { monthlyRequests: "9007199254740992" },
    { cacheHitShare: "101" }, { cacheHours: "-1" }, { outputTokens: " " }])("rejects %o", fields => {
    expect(() => estimate(undefined, fields)).toThrow();
  });

  it("ends the dated promotion at the published boundary", () => {
    expect(flashPromotionActive(new Date("2026-12-31T23:59:59Z"))).toBe(true);
    expect(flashPromotionActive(new Date("2027-01-01T00:00:00Z"))).toBe(false);
  });
});

it("rejects annual cent overflow even when monthly token count is safe", () => {
  const row = estimate(undefined, { monthlyRequests: "8000000000000000", inputTokens: "0", outputTokens: "1" });
  expect(() => totals(Array(40).fill(row))).toThrow(/cent precision/);
});

it("filters context-limited Mistral replacements", () => {
  const r = estimate("mistral-large-4-0", { inputTokens: "300000" });
  expect(r.options.map(o => o.model.id)).toEqual(["mistral-large-4-0"]);
});

it("never infers Mistral hits on an alternative without same-model evidence", () => {
  const r = estimate("mistral-small-2603", { repeatedPrefixShare: "100", cacheHitShare: "99" });
  expect(r.options.find(o => o.model.id === "mistral-large-4-0")?.cachingSavings).toBe(0);
});

it("keeps an illustrative cache pair separate from the nine-field forecast", () => {
  const r = estimate(undefined, { inputTokens: "2000", repeatedPrefixShare: "100", batchProcessingShare: "0" });
  expect(r.illustrative.cachePair).toBeCloseTo(0.0028, 8);
  expect(r.illustrative.routeOne).toBe(0);
  expect(r.cachingSavings).toBe(0);
  expect(r.optimizedCost).toBe(r.standard);
});

it("illustrates one eligible classification route without assuming traffic", () => {
  const r = estimate(undefined, { taskType: "classification", qualityRequirement: "cheapest-that-works" });
  expect(r.illustrative.routeOne).toBeCloseTo(0.02765, 8);
  expect(r.routingSavings).toBe(0);
  expect(r.committedCapacity.committedCapacityCost).toBeCloseTo(2.8);
});

it("keeps only independently priced DeepSeek endpoints", () => {
  expect(MODEL_PRICING.filter(m => getProvider(m.id) === "deepseek").map(m => m.id).sort())
    .toEqual(["deepseek-flash", "deepseek-v4-pro"]);
  expect(() => getProvider("deepseek-v4-flash")).toThrow();
  expect(estimate("deepseek-v4-pro").options.map(o => o.model.quality)).toEqual([3]);
});

it("does not illustrate a cache pair with fewer than two remaining requests", () => {
  for (const [monthlyRequests, batchProcessingShare] of [["1", "0"], ["100", "100"]]) {
    const r = estimate(undefined, { monthlyRequests, batchProcessingShare, inputTokens: "5000", repeatedPrefixShare: "100" });
    expect(r.illustrative.cachePair).toBe(0);
  }
});

it("preserves whole prefix tokens at a floating-point boundary", () => {
  const r = estimate("gpt-6.2-sol", { inputTokens: "10000", repeatedPrefixShare: "29", cacheHitShare: "90", batchProcessingShare: "0" });
  expect(r.cachingSavings).toBeCloseTo(29 * (0.9 * 1.9 - 0.1 * 0.5), 9);
});

it("does not treat a requested routing share as actual below-floor traffic", () => {
  const r = calculateRoutingSavings({...workload, batchProcessingShare:"0"}, lookup(workload.model), 100);
  expect(r.appliedShare).toBe(0);
  expect(r.routingSavings).toBe(0);
});

it("keeps optional batch monotone and paths disjoint across the catalog", () => {
  for (const model of MODEL_PRICING) {
    let previous = Infinity;
    for (const batch of [0, 5, 30, 50, 75]) {
      const r = estimate(model.id, {
        taskType:"classification", qualityRequirement:"cheapest-that-works",
        batchProcessingShare:String(batch), easyRequestShare:"25", inputTokens:"10000",
        cacheHitShare:"80", repeatedPrefixShare:"75",
      });
      expect(r.optimizedCost).toBeLessThanOrEqual(previous + 1e-9);
      expect(r.options[0].model.id).toBe(r.model.id);
      for (const o of r.options) {
        expect(o.batchShare + o.routeShare + o.cacheShare).toBeLessThanOrEqual(1 + 1e-12);
        expect(o.standard - o.batchSavings - o.routingSavings - o.cachingSavings).toBeCloseTo(o.cost, 9);
      }
      previous = r.optimizedCost;
    }
  }
});
