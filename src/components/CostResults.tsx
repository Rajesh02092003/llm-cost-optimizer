import SpotCheck from "./SpotCheck";
import type { WorkloadInput } from "@/lib/cost_engine";
import { calculateReport, type Report } from "@/lib/report";
import LeadCaptureForm from "./LeadCaptureForm";

import PriceDropSignup from "./PriceDropSignup";
import { labels } from "@/lib/workload-labels";

type Workload = WorkloadInput & { id: number };
type Props = { workloads: Workload[] };

function publicBookingLink() {
  const value = process.env.NEXT_PUBLIC_METERLINE_BOOKING_URL;
  if (!value) return null;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password ? url.href : null;
  } catch {
    return null;
  }
}
const booking = publicBookingLink();

const money = (n: number) =>
  n > 0 && n < 0.01 ? "<$0.01" : n < 0 && n > -0.01 ? "−<$0.01" : new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: (n > 1000 && n < 1000.005) || (n < 50 && n > 49.995) ? 6 : 2,
  }).format(n);

export default function CostResults({ workloads }: Props) {
  if (!workloads.length) return null;
  return <ReportSummary report={calculateReport(workloads)} live />;
}

export function ReportSummary({ report, live = false }: { report: Report; live?: boolean }) {
  const { results, summary, promotion } = report;
  const workloads = results.map(row => row.workload);
  if (results.length === 0) return null;

  const { currentTotal, optimizedTotal, monthlySavings, annualSavings, committed: listCommitment } =
    summary;
  const percent = (n: number) => (n * 100).toLocaleString("en-US", { maximumFractionDigits: 3 }) + "%";

  const leverTotals = {
    "Model change": results.reduce((s, x) => s + x.calc.downgradeSavings, 0),
    batch: results.reduce((s, x) => s + x.calc.batchSavings, 0),
    routing: results.reduce((s, x) => s + x.calc.routingSavings, 0),
    caching: results.reduce((s, x) => s + x.calc.cachingSavings, 0),
  };

  const maxLever = Math.max(...Object.values(leverTotals).map(Math.abs), 1);
  const maxCost = Math.max(currentTotal, optimizedTotal, 1);

  return (
    <section
      id="results" aria-labelledby="results-title"
      className="mt-8 min-w-0 rounded-xl border border-slate-300 bg-white p-3 shadow-sm sm:p-6"
    >
      <h2 id="results-title" className="text-xl font-bold text-slate-900">
        Cost Optimization Results
      </h2>

      <p className="mt-2 text-[0.975rem] leading-relaxed text-slate-700">
        USD at standard text rates before discounts. The comparison uses average request sizes and
        the lowest estimated cost among tested same-provider configurations. Individual requests may
        cross pricing or token limits. Tiers are estimates. Annual figures use {live ? "today’s" : "the saved"} rates × 12.
      </p>

      {workloads.some(w => w.provider === "google-gemini") && (
        <p className="mt-2 text-[0.975rem] text-slate-700">
          {promotion ? "Gemini 3.8 and 3.6 Flash use promotional rates through December 31, 2026. Annual figures do not forecast the price change." : "Gemini 3.8 and 3.6 Flash use post-promotion rates from January 1, 2027."}{" "}
          Google routes 3.5 Flash requests to 3.6 Flash. The estimate excludes cache hits within batches.
        </p>
      )}

      <div className={`metrics mt-8 grid min-w-0 gap-5 min-[520px]:grid-cols-2 lg:grid-cols-4 ${monthlySavings < 0 ? "increase" : ""}`}>
        {[
          ["Current Monthly Spend", currentTotal],
          ["Optimized Monthly Spend", optimizedTotal],
          [monthlySavings < 0 ? "Monthly Cost Increase" : "Monthly Savings", Math.abs(monthlySavings)],
          [annualSavings < 0 ? "Annual Cost Increase" : "Annual Savings", Math.abs(annualSavings)],
        ].map(([label, value]) => (
          <div
            key={String(label)}
            className="min-w-0 rounded-lg border border-slate-200 bg-slate-50 p-4"
          >
            <p className="text-[0.975rem] font-semibold text-slate-700">{label}</p>
            <p className="mt-2 text-xl font-bold text-slate-900">
              {money(Number(value))}
            </p>
          </div>
        ))}
      </div>

      {monthlySavings > 1000 && (
        <aside className="mt-6 rounded-xl border border-blue-200 bg-blue-50 p-5 text-blue-800">
          <h3 className="text-xl font-bold">Explore committed capacity with Meterline</h3>
          <p className="my-2">Estimated monthly savings exceed $1,000. Compare a commitment with your optimized spend.</p>
          <div className="flex flex-wrap items-center gap-4">
            {booking && <a className="rounded-lg bg-blue-700 px-4 py-2 font-semibold text-white hover:bg-blue-800" href={booking} rel="noreferrer">Book a call with Meterline</a>}
            <a className="font-semibold underline underline-offset-4" href="#capacity">Review the Meterline capacity scenario</a>
          </div>
        </aside>
      )}
      {(currentTotal < 50 || monthlySavings < 50) && (
        <aside className="mt-6 rounded-lg border border-slate-300 bg-slate-50 p-4 text-[0.975rem] text-slate-800">
          <h3 className="font-bold">{monthlySavings < 0 ? "Meeting the quality floor increases spend" : "Limited savings at this volume"}</h3>
          <p className="my-2">{monthlySavings < 0 ? "The eligible configuration costs more than your current setup. Review quality before switching." : "Estimated monthly savings are below $50. A switch may cost more effort than it saves."}</p>

          {live && <PriceDropSignup models={workloads.map(w => w.model)} />}
        </aside>
      )}

      <div className="report-charts">
        <div className="min-w-0">
          <h3 className="text-xl font-bold text-slate-900">
            Monthly Cost Comparison
          </h3>

          {[
            ["Current", currentTotal, "bg-slate-600"],
            ["Optimized", optimizedTotal, "bg-blue-600"],
          ].map(([label, value, color]) => (
            <div key={String(label)} className="mt-4 min-w-0">
              <div className="mb-1 flex flex-wrap justify-between gap-2 text-[0.975rem] font-semibold text-slate-800">
                <span>{label}</span>
                <span>{money(Number(value))}</span>
              </div>

              <div className="h-2 rounded-full bg-slate-200">
                <div
                  className={`h-2 rounded-full ${color}`}
                  style={{
                    width: `${(Number(value) / maxCost) * 100}%`,
                  }}
                />
              </div>
            </div>
          ))}
        </div>

        <div className="min-w-0">
          <h3 className="text-xl font-bold text-slate-900">
            Savings by Optimization Lever
          </h3>

          <p className="mt-1 text-[0.975rem] leading-relaxed text-slate-600">
            Model change → batch → routing → caching. We price the selected model first, then
            apply each discount to separate traffic. Negative values are added cost.
          </p>

          <div className="grid gap-x-8 gap-y-3 sm:grid-cols-2">
            {Object.entries(leverTotals).map(([name, value]) => (
              <div key={name} className="mt-3 min-w-0">
                <div className="mb-1 flex flex-wrap justify-between gap-2 text-[0.975rem] capitalize text-slate-800">
                  <span className="font-medium">{name}</span>
                  <strong>{money(value)}</strong>
                </div>

                <div className="h-2 rounded-full bg-slate-200">
                  <div
                    className={value < 0 ? "h-2 rounded-full bg-amber-600" : "h-2 rounded-full bg-blue-600"}
                    style={{
                      width: `${(Math.abs(value) / maxLever) * 100}%`,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-8 min-w-0">
        <h3 className="text-xl font-bold text-slate-900">
          Per-Workload Breakdown
        </h3>

        {results.map(({ workload, current, calc, calc: { options } }, index) => (
          <article
            key={workload.id}
            className="mt-4 min-w-0 rounded-lg border border-slate-300 bg-white p-3 sm:p-4"
          >
            <h4 className="break-words font-bold text-slate-900">
              Workload {index + 1} · {labels[workload.provider]} · {labels[workload.taskType]}
            </h4>

            <div className="mt-3 grid min-w-0 gap-2 text-[0.975rem] text-slate-800 sm:grid-cols-2">
              <p className="break-words">
                Current model:{" "}
                <strong className="text-slate-900">{current.name}</strong>
              </p>

              <p className="break-words">
                Recommended model:{" "}
                <strong className="text-slate-900">
                  {calc.model.name}
                </strong>
              </p>

              <p>
                Current cost: <strong>{money(calc.currentCost)}</strong>
              </p>
              <p>
                Recommended standard cost: <strong>{money(calc.standard)}</strong>
              </p>
              <p>
                Optimized cost: <strong>{money(calc.optimizedCost)}</strong>
              </p>

              <p className={calc.optimizedCost > calc.currentCost ? "font-bold text-amber-900" : "font-bold text-green-800"}>
                {calc.optimizedCost > calc.currentCost ? "Cost increase" : "Total savings"}:{" "}
                {money(Math.abs(calc.currentCost - calc.optimizedCost))}
              </p>

              <p>Model change: {money(calc.downgradeSavings)}</p>
              <p>Batch: {money(calc.batchSavings)}</p>

              <p className="break-words">
                Routing{calc.routingSavings > 0 && " to " + calc.routingModel.name}:{" "}
                {money(calc.routingSavings)}
              </p>

              <p>Caching: {money(calc.cachingSavings)}</p>
            </div>

            {live && current.id !== calc.model.id && [current, calc.model].every(m =>
              ["openai/gpt-oss-120b", "openai/gpt-oss-20b"].includes(m.id)) &&
              <SpotCheck key={JSON.stringify(workload)} workload={workload} />}
            {calc.qualityWarning && (
              <p className="mt-3 rounded border border-amber-300 bg-amber-50 p-2 text-[0.975rem] text-amber-900">
                {calc.qualityWarning}
              </p>
            )}

            <p className="mt-3 text-[0.975rem] leading-relaxed text-slate-700">
              Required tier {calc.requiredQuality} of 3 based on task and preference.{" "}
              {calc.model.id === current.id
                ? "Keep this model because no tested eligible configuration costs less."
                : "This model meets the quality floor at the lowest monthly cost among the configurations compared."}
              {Number(workload.batchProcessingShare) > 0 && !calc.batchSavings && " No batch discount was applied."}
            </p>

            <p className="mt-2 text-[0.975rem] leading-relaxed text-slate-600">
              Batch {percent(calc.batchShare)} · Routed {percent(calc.routeShare)} · Cache path {percent(calc.cacheShare)} ·
              Regular {percent(Math.max(0, 1 - calc.batchShare - calc.routeShare - calc.cacheShare))}.
              {" "}{calc.cacheWriteNote}
              {calc.cacheShare > 0 && ` Estimated prefix hits on that path: ${percent(calc.hitShare)}.
                Write premium ${money(calc.writePremium)}, storage ${money(calc.storage)} included.`}
              {workload.provider === "mistral" && " Separate output limits unverified."}
              {workload.provider === "deepseek" && " Baseline assumes peak traffic. No separate middle-tier endpoint is listed."}
            </p>

            <p className="mt-2 text-[0.975rem] leading-relaxed text-slate-700">
              Assumed cache hits {percent(Number(workload.cacheHitShare || 0) / 100)} on the remaining traffic.
              {" "}Only the chosen allocation above counts toward monthly savings.
              {!Number(workload.cacheHitShare) && calc.illustrative.cachePair > 0 && ` One matching reuse after one cold write could save $${calc.illustrative.cachePair.toFixed(6)} per pair at standard rates, assuming eligible caching without storage fees.`}
              {Number(workload.easyRequestShare) > 0 && (calc.routingScenario
                ? ` Routing alone at list prices: send ${workload.easyRequestShare}% to ${calc.routingScenario.destination} and keep the rest on ${current.name}. Estimated cost ${money(calc.routingScenario.cost)}/month, saving ${money(calc.routingScenario.savings)}/month. Do not add this comparison to the total.`
                : " No cheaper tier 1 split meets the quality and token limits for this workload.")}
              {!Number(workload.easyRequestShare) && calc.illustrative.routeOne > 0 && ` Moving one eligible non-batch request from the original model to the smallest tier would save $${calc.illustrative.routeOne.toFixed(6)} before any model change.`}
            </p>

            <h5 className="mt-5 font-bold text-slate-900">
              Eligible models · up to 3 by optimized monthly cost
            </h5>

            {options.length === 0 ? (
              <p className="mt-2 text-[0.975rem] text-slate-600">
                No eligible model options found.
              </p>
            ) : (
              options.map(({ model, cost, standard }) => (
                <div
                  key={model.id}
                  className="mt-2 flex min-w-0 flex-wrap justify-between gap-2 rounded border border-slate-200 bg-slate-50 p-3 text-[0.975rem] text-slate-800"
                >
                  <span className="min-w-0 break-words">
                    <strong className="text-slate-900">{model.name}</strong> ·{" "}
                    {model.tier} (tier {model.quality})
                    <span className="block text-slate-700">
                      {model.quality === calc.requiredQuality
                        ? "Meets the minimum tier."
                        : "Above the required tier."}
                      {cost > options[0].cost ? " Costs more than the lowest eligible option." : " Lowest eligible price."}
                      {model.availability === "Preview" && " Preview availability may change."}
                    </span>
                  </span>

                  <span className="font-semibold">{money(cost)} / month · {money(standard)} standard</span>
                </div>
              ))
            )}

            {calc.deepSeekOffPeak && (
              <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50 p-3 text-[0.975rem] text-slate-800">
                <strong className="text-slate-900">
                  DeepSeek off-peak alternative (separate scenario)
                </strong>

                <p className="mt-2">
                  {calc.downgradeModel.name} at the estimated eligible hit rate, without routing.
                  Peak estimate: {money(calc.deepSeekOffPeak.peakCost)}
                </p>

                <p>
                  Off-peak estimate: {money(calc.deepSeekOffPeak.offPeakCost)}
                </p>

                <p>
                  Potential difference: {money(calc.deepSeekOffPeak.savings)}
                </p>
              </div>
            )}
          </article>
        ))}
      </div>

      <div id="capacity" tabIndex={-1} className="mt-8 rounded-lg border border-blue-300 bg-blue-50 p-4">
        <h3 className="font-bold text-slate-900">
          Committed Capacity Scenario
        </h3>

        <p className="mt-2 text-[0.975rem] leading-relaxed text-slate-800">
          Meterline assumes 20% off the recommended models’ standard list price before any other discounts.
        </p>

        <p className="mt-2 text-xl font-bold text-slate-900">
          {money(listCommitment.committedCapacityCost)} / month
        </p>

        <p className="text-[0.975rem] font-semibold text-green-800">
          Discount from list:{" "}
          {money(listCommitment.committedCapacitySavings)} / month
        </p>

        <p className="mt-2 text-[0.975rem] leading-relaxed text-slate-700">
          This scenario is excluded from headline savings.
          {" "}Compared with the optimized plan, it costs{" "}
          {optimizedTotal === listCommitment.committedCapacityCost ? "the same" :
            money(Math.abs(optimizedTotal - listCommitment.committedCapacityCost)) +
            (optimizedTotal > listCommitment.committedCapacityCost ? " less per month" : " more per month")}.
        </p>
      </div>

      {live && <LeadCaptureForm key={JSON.stringify(workloads)} workloads={workloads} />}
    </section>
  );
}
