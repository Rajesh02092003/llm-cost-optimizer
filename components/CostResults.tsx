import {
  MODEL_PRICING,
  calculateWorkloadCost,
  calculateCommittedCapacity,
  calculateRoutingSavings,
  type ModelPricing,
} from "@/lib/cost_engine";

type Workload = {
  id: number;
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

type Props = {
  workloads: Workload[];
};

const EASY_REQUEST_SHARE = 30;

const money = (value: number) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 2,
  }).format(value);

function belongsToProvider(model: ModelPricing, provider: string) {
  switch (provider) {
    case "openai":
      return model.id.startsWith("gpt-6");
    case "anthropic":
      return model.id.startsWith("claude-");
    case "google-gemini":
      return model.id.startsWith("gemini-");
    case "mistral":
      return (
        model.id.startsWith("mistral-") || model.id.startsWith("ministral-")
      );
    case "deepseek":
      return model.id.startsWith("deepseek-");
    case "groq":
      return model.id.startsWith("openai/") || model.id.startsWith("qwen/");
    default:
      return false;
  }
}

function getRequiredQuality(requirement: string) {
  if (requirement === "must-stay-frontier") return 3;
  if (requirement === "good-enough") return 2;
  return 1;
}

function estimateModelCost(workload: Workload, model: ModelPricing) {
  const requests = Number(workload.monthlyRequests);
  const input = requests * Number(workload.inputTokens);
  const output = requests * Number(workload.outputTokens);

  return (
    (input / 1_000_000) * model.input + (output / 1_000_000) * model.output
  );
}

// Calculates costs with the same cache/batch pricing rules
// used by the existing cost engine.
function estimateDiscountedCost(
  workload: Workload,
  model: ModelPricing,
  includeCaching: boolean,
  includeBatch: boolean,
) {
  const requests = Number(workload.monthlyRequests);
  const inputTokens = requests * Number(workload.inputTokens);
  const outputTokens = requests * Number(workload.outputTokens);

  const cacheShare = includeCaching
    ? Number(workload.repeatedPrefixShare) / 100
    : 0;

  const batchShare = includeBatch
    ? Number(workload.batchProcessingShare) / 100
    : 0;

  // Batch takes precedence over caching.
  const cacheEligible = cacheShare * (1 - batchShare);

  const cachedTokens = inputTokens * cacheEligible;
  const batchInputTokens = inputTokens * batchShare;
  const batchOutputTokens = outputTokens * batchShare;

  return (
    ((inputTokens - cachedTokens - batchInputTokens) / 1_000_000) *
      model.input +
    (cachedTokens / 1_000_000) * (model.cachedInput ?? model.input) +
    (batchInputTokens / 1_000_000) * (model.batchInput ?? model.input) +
    ((outputTokens - batchOutputTokens) / 1_000_000) * model.output +
    (batchOutputTokens / 1_000_000) * (model.batchOutput ?? model.output)
  );
}

// Applies routing to the easy-request share while preserving
// caching and batch pricing for both model portions.
function estimateRoutedCost(
  workload: Workload,
  mainModel: ModelPricing,
  routingModel: ModelPricing,
  includeCaching: boolean,
  includeBatch: boolean,
) {
  const easyShare = EASY_REQUEST_SHARE / 100;
  const remainingShare = 1 - easyShare;

  const mainWorkload = {
    ...workload,
    monthlyRequests: String(Number(workload.monthlyRequests) * remainingShare),
  };

  const easyWorkload = {
    ...workload,
    monthlyRequests: String(Number(workload.monthlyRequests) * easyShare),
  };

  return (
    estimateDiscountedCost(
      mainWorkload,
      mainModel,
      includeCaching,
      includeBatch,
    ) +
    estimateDiscountedCost(
      easyWorkload,
      routingModel,
      includeCaching,
      includeBatch,
    )
  );
}

function contributionWidth(value: number, total: number) {
  if (total <= 0) return 0;
  return Math.min(100, Math.max(0, (value / total) * 100));
}

export default function CostResults({ workloads }: Props) {
  const results = workloads
    .map((workload) => {
      const currentModel = MODEL_PRICING.find(
        (model) => model.id === workload.model,
      );

      if (!currentModel) return null;

      const calculation = calculateWorkloadCost(workload, currentModel);

      const routing = calculateRoutingSavings(
        workload,
        calculation.downgradeModel,
        EASY_REQUEST_SHARE,
      );

      // Sequential stages prevent overlapping savings
      // from being added more than once.
      const currentCost = calculation.currentCost;

      const downgradeCost = estimateDiscountedCost(
        workload,
        calculation.downgradeModel,
        false,
        false,
      );

      const routedCost = estimateRoutedCost(
        workload,
        calculation.downgradeModel,
        routing.routingModel,
        false,
        false,
      );

      const cachedCost = estimateRoutedCost(
        workload,
        calculation.downgradeModel,
        routing.routingModel,
        true,
        false,
      );

      const finalCost = estimateRoutedCost(
        workload,
        calculation.downgradeModel,
        routing.routingModel,
        true,
        true,
      );

      const downgradeSavings = Math.max(0, currentCost - downgradeCost);

      const routingSavings = Math.max(0, downgradeCost - routedCost);

      const cachingSavings = Math.max(0, routedCost - cachedCost);

      const batchSavings = Math.max(0, cachedCost - finalCost);

      const options = MODEL_PRICING.filter(
        (model) =>
          belongsToProvider(model, workload.provider) &&
          model.quality >= getRequiredQuality(workload.qualityRequirement),
      )
        .map((model) => ({
          model,
          cost: estimateModelCost(workload, model),
        }))
        .sort((a, b) => a.cost - b.cost)
        .slice(0, 3);

      return {
        workload,
        currentModel,
        calculation,
        options,
        routingModel: routing.routingModel,
        currentCost,
        optimizedCost: finalCost,
        contributions: {
          downgrade: downgradeSavings,
          routing: routingSavings,
          caching: cachingSavings,
          batch: batchSavings,
        },
      };
    })
    .filter((result) => result !== null);

  const currentTotal = results.reduce((sum, item) => sum + item.currentCost, 0);

  const optimizedTotal = results.reduce(
    (sum, item) => sum + item.optimizedCost,
    0,
  );

  const monthlySavings = Math.max(0, currentTotal - optimizedTotal);

  const annualSavings = monthlySavings * 12;

  const totalContributions = results.reduce(
    (totals, item) => ({
      downgrade: totals.downgrade + item.contributions.downgrade,
      routing: totals.routing + item.contributions.routing,
      caching: totals.caching + item.contributions.caching,
      batch: totals.batch + item.contributions.batch,
    }),
    {
      downgrade: 0,
      routing: 0,
      caching: 0,
      batch: 0,
    },
  );

  const capacity = calculateCommittedCapacity(optimizedTotal);

  const maxCost = Math.max(currentTotal, optimizedTotal, 1);

  const levers = [
    {
      name: "Model Downgrade",
      amount: totalContributions.downgrade,
      color: "bg-blue-600",
      explanation:
        "Move to a lower-cost model that meets the selected quality requirement.",
    },
    {
      name: "Model Routing",
      amount: totalContributions.routing,
      color: "bg-purple-600",
      explanation: `Route an assumed ${EASY_REQUEST_SHARE}% of easy requests to a smaller model.`,
    },
    {
      name: "Prompt Caching",
      amount: totalContributions.caching,
      color: "bg-emerald-600",
      explanation:
        "Use cached-input pricing for eligible repeated prompt prefixes.",
    },
    {
      name: "Batch Processing",
      amount: totalContributions.batch,
      color: "bg-amber-500",
      explanation:
        "Use batch pricing for requests that can wait up to 24 hours.",
    },
  ];

  return (
    <section className="mt-8 rounded-xl border border-slate-200 bg-white p-6 shadow-sm text-slate-900">
      <h2 className="text-2xl font-bold text-slate-900">
        Cost Optimization Results
      </h2>

      <p className="mt-2 text-sm text-slate-700">
        Your estimated costs and potential savings based on the workload details
        and model pricing.
      </p>

      {/* Headline metrics */}
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
          <p className="text-sm font-medium text-slate-700">
            Current Monthly Spend
          </p>
          <p className="mt-2 text-2xl font-bold text-slate-950">
            {money(currentTotal)}
          </p>
        </div>

        <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
          <p className="text-sm font-medium text-slate-700">
            Optimized Monthly Spend
          </p>
          <p className="mt-2 text-2xl font-bold text-emerald-700">
            {money(optimizedTotal)}
          </p>
        </div>

        <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
          <p className="text-sm font-medium text-slate-700">Annual Savings</p>
          <p className="mt-2 text-2xl font-bold text-emerald-700">
            {money(annualSavings)}
          </p>
          <p className="mt-1 text-xs text-slate-600">
            Monthly savings: {money(monthlySavings)}
          </p>
        </div>
      </div>

      {/* Cost comparison */}
      <div className="mt-8">
        <h3 className="text-lg font-bold text-slate-900">
          Monthly Cost Comparison
        </h3>

        <div className="mt-4 space-y-4">
          <div>
            <div className="mb-2 flex justify-between gap-3 text-sm font-medium text-slate-800">
              <span>Current Cost</span>
              <span>{money(currentTotal)}</span>
            </div>
            <div className="h-4 overflow-hidden rounded-full bg-slate-200">
              <div
                className="h-full rounded-full bg-blue-600"
                style={{
                  width: `${(currentTotal / maxCost) * 100}%`,
                }}
              />
            </div>
          </div>

          <div>
            <div className="mb-2 flex justify-between gap-3 text-sm font-medium text-slate-800">
              <span>Optimized Cost</span>
              <span>{money(optimizedTotal)}</span>
            </div>
            <div className="h-4 overflow-hidden rounded-full bg-slate-200">
              <div
                className="h-full rounded-full bg-emerald-600"
                style={{
                  width: `${(optimizedTotal / maxCost) * 100}%`,
                }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Savings contribution */}
      <div className="mt-8 rounded-xl border border-slate-200 p-5">
        <h3 className="text-lg font-bold text-slate-900">
          Savings Contribution by Optimization Lever
        </h3>

        <p className="mt-2 text-sm text-slate-700">
          Each saving is calculated sequentially. This avoids counting the same
          traffic savings more than once.
        </p>

        <div className="mt-5 space-y-5">
          {levers.map((lever) => (
            <div key={lever.name}>
              <div className="mb-2 flex flex-wrap justify-between gap-2 text-sm">
                <span className="font-semibold text-slate-900">
                  {lever.name}
                </span>
                <span className="font-bold text-slate-900">
                  {money(lever.amount)}
                </span>
              </div>

              <div className="h-3 overflow-hidden rounded-full bg-slate-200">
                <div
                  className={`h-full rounded-full ${lever.color}`}
                  style={{
                    width: `${contributionWidth(
                      lever.amount,
                      monthlySavings,
                    )}%`,
                  }}
                />
              </div>

              <p className="mt-1 text-xs text-slate-700">{lever.explanation}</p>
            </div>
          ))}
        </div>

        <p className="mt-5 border-t border-slate-200 pt-4 text-sm font-semibold text-slate-900">
          Total estimated monthly savings: {money(monthlySavings)}
        </p>
      </div>

      {/* Workload details */}
      <div className="mt-8">
        <h3 className="text-lg font-bold text-slate-900">Workload Breakdown</h3>

        {results.map((item, index) => {
          const savings = Math.max(0, item.currentCost - item.optimizedCost);

          return (
            <div
              key={item.workload.id}
              className="mt-4 rounded-xl border border-slate-200 p-5"
            >
              <h4 className="text-base font-bold text-slate-900">
                Workload {index + 1}: {item.workload.taskType}
              </h4>

              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <div className="rounded-lg bg-slate-50 p-3">
                  <p className="text-xs font-medium text-slate-600">
                    Current Model
                  </p>
                  <p className="mt-1 font-semibold text-slate-900">
                    {item.currentModel.name}
                  </p>
                </div>

                <div className="rounded-lg bg-slate-50 p-3">
                  <p className="text-xs font-medium text-slate-600">
                    Recommended Model
                  </p>
                  <p className="mt-1 font-semibold text-slate-900">
                    {item.calculation.downgradeModel.name}
                  </p>
                </div>

                <div className="rounded-lg bg-slate-50 p-3">
                  <p className="text-xs font-medium text-slate-600">
                    Current Monthly Cost
                  </p>
                  <p className="mt-1 font-semibold text-slate-900">
                    {money(item.currentCost)}
                  </p>
                </div>

                <div className="rounded-lg bg-slate-50 p-3">
                  <p className="text-xs font-medium text-slate-600">
                    Optimized Monthly Cost
                  </p>
                  <p className="mt-1 font-semibold text-emerald-700">
                    {money(item.optimizedCost)}
                  </p>
                </div>
              </div>

              <p className="mt-4 text-sm font-bold text-emerald-700">
                Estimated Monthly Savings: {money(savings)}
              </p>

              <div className="mt-4 rounded-lg bg-slate-50 p-3">
                <h5 className="font-semibold text-slate-900">
                  Optimization Order
                </h5>

                <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm text-slate-800">
                  <li>
                    Select the cheapest eligible model for the required quality
                    tier.
                  </li>
                  <li>
                    Route the assumed {EASY_REQUEST_SHARE}% easy requests to{" "}
                    {item.routingModel.name}.
                  </li>
                  <li>Apply prompt caching to eligible repeated prefixes.</li>
                  <li>
                    Apply batch pricing to requests that can wait up to 24
                    hours.
                  </li>
                </ol>
              </div>

              <p className="mt-3 text-sm text-slate-700">
                {item.currentModel.id === item.calculation.downgradeModel.id
                  ? "No cheaper same-provider model meeting the selected quality requirement was found. The current model is retained."
                  : "The recommended model is a lower-cost option that meets the selected minimum quality tier."}
              </p>

              {/* Top three options */}
              <h5 className="mt-5 font-bold text-slate-900">
                Top Model Options
              </h5>

              <p className="mt-1 text-xs text-slate-600">
                Base monthly estimates before caching, batch processing, and
                routing.
              </p>

              <div className="mt-3 space-y-3">
                {item.options.map(({ model, cost }) => {
                  const meetsRequirement =
                    model.quality >=
                    getRequiredQuality(item.workload.qualityRequirement);

                  const tradeOff =
                    model.quality === 3
                      ? "Higher quality tier; generally higher cost."
                      : model.quality === 2
                        ? "Balanced cost and capability."
                        : "Lower cost; check suitability for complex tasks.";

                  return (
                    <div
                      key={model.id}
                      className="rounded-lg border border-slate-200 p-3"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <p className="font-semibold text-slate-900">
                            {model.name}
                          </p>
                          <p className="mt-1 text-xs text-slate-700">
                            Quality tier: {model.tier}
                          </p>
                        </div>

                        <p className="font-bold text-slate-900">
                          {money(cost)} / month
                        </p>
                      </div>

                      <p className="mt-2 text-sm text-slate-700">{tradeOff}</p>

                      {!meetsRequirement && (
                        <p className="mt-1 text-xs font-medium text-amber-700">
                          Does not meet the selected quality requirement.
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      {/* Committed capacity */}
      <div className="mt-8 rounded-xl border border-blue-200 bg-blue-50 p-5">
        <h3 className="font-bold text-slate-900">
          Committed Capacity Scenario
        </h3>

        <p className="mt-2 text-sm text-slate-800">
          Assuming a flat 20% discount on the optimized monthly cost through
          committed capacity:
        </p>

        <p className="mt-3 text-xl font-bold text-slate-900">
          {money(capacity.committedCapacityCost)} / month
        </p>

        <p className="mt-2 text-sm font-semibold text-emerald-700">
          Additional scenario savings:{" "}
          {money(capacity.committedCapacitySavings)} / month
        </p>

        <p className="mt-2 text-xs text-slate-700">
          This is a separate scenario and is not included in the main optimized
          cost or savings figures.
        </p>
      </div>

      {/* Meterline recommendation */}
      {monthlySavings > 1000 && (
        <div className="mt-6 rounded-xl border border-blue-300 bg-blue-50 p-5">
          <h3 className="text-lg font-bold text-slate-900">
            Explore Meterline
          </h3>

          <p className="mt-2 text-sm text-slate-800">
            Your estimated savings exceed $1,000 per month. Meterline may help
            capture additional savings through committed API capacity and model
            routing.
          </p>
        </div>
      )}

      {/* Low-savings message */}
      {(monthlySavings < 50 || optimizedTotal >= currentTotal) && (
        <div className="mt-6 rounded-xl border border-slate-300 bg-slate-50 p-5">
          <h3 className="font-bold text-slate-900">
            Your Stack Is Already Relatively Efficient
          </h3>

          <p className="mt-2 text-sm text-slate-800">
            Based on the current inputs, large additional savings may not be
            realistic. We don&apos;t want to overstate the potential savings.
          </p>

          <p className="mt-3 text-sm font-medium text-slate-800">
            Interested in price changes? A “Tell me when prices drop for my
            stack” signup can be added when the notification service is
            connected.
          </p>
        </div>
      )}
    </section>
  );
}
