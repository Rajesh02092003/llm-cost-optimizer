import { cache, Suspense } from "react";
import { notFound } from "next/navigation";
import ShareReport from "@/components/ShareReport";
import { readReport, reportOrigin } from "@/lib/lead-store";
import { dollars, reportMetadata, savingsLabel } from "@/lib/public-report";

type Props = { params: Promise<{ token: string }> };

const lookup = cache(async (token: string) => {
  const report = await readReport(token).catch(() => undefined);
  if (report === null) notFound();
  return report;
});

export async function generateMetadata({ params }: Props) {
  const { token } = await params;
  const report = await lookup(token);
  return report ? reportMetadata(reportOrigin() + "/reports/" + token, report.summary.monthlySavings)
    : { title: "Report unavailable", robots: { index: false } };
}

async function SavedReport({ params }: Props) {
  const { token } = await params;
  const report = await lookup(token);
  if (report === undefined) return <p>Report temporarily unavailable. Please try again later.</p>;
  const { summary, results } = report;
  return (
    <article className="space-y-5 text-slate-900">
      <header className="rounded-2xl bg-slate-950 p-5 text-white sm:p-9">
        <p className="font-semibold text-teal-300">TokenTuner by Meterline / Shared cost report</p>
        <h1 className="my-4 text-3xl font-bold sm:text-4xl">{savingsLabel(summary.monthlySavings)}</h1>
        <dl className="grid gap-4 sm:grid-cols-3">
          {Object.entries({ "Current monthly spend": summary.currentTotal,
            "Optimized monthly spend": summary.optimizedTotal, "Annual savings": summary.annualSavings })
            .map(([label, amount]) => <div key={label}><dt className="text-slate-300">{label}</dt>
              <dd className="text-xl font-semibold">{dollars(amount)}</dd></div>)}
        </dl>
      </header>
      <p>Estimates reflect pricing when the report was saved. Annual savings assume 12 months of the same usage.</p>
      {results.map(({ workload, current, calc }, index) => (
        <section key={index} className="rounded-xl border border-slate-300 bg-white p-4 sm:p-6">
          <h2 className="text-lg font-bold">Workload {index + 1} · {current}</h2>
          <p className="text-slate-700">{workload.monthlyRequests.toLocaleString("en-US")} requests/month · {workload.inputTokens} input and {workload.outputTokens} output tokens per request</p>
          <p className="my-3 font-semibold">Recommended model: {calc.model}</p>
          <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {Object.entries({ "Current cost": calc.currentCost, "Optimized cost": calc.optimizedCost,
              "Monthly savings": calc.currentCost - calc.optimizedCost, "Model change": calc.downgradeSavings,
              Caching: calc.cachingSavings, Batch: calc.batchSavings, Routing: calc.routingSavings })
              .map(([label, amount]) => <div className="rounded-lg bg-slate-50 p-3" key={label}>
                <dt className="text-sm text-slate-700">{label}</dt><dd className="font-bold">{dollars(amount)}</dd>
              </div>)}
          </dl>
        </section>
      ))}
      <ShareReport url={reportOrigin() + "/reports/" + token} />
    </article>
  );
}

export default function ReportPage({ params }: Props) {
  return (
    <main className="min-h-screen py-8 [overflow-wrap:anywhere]">
      <div className="content-shell">
        <Suspense fallback={<p>Loading saved report…</p>}>
          <SavedReport params={params} />
        </Suspense>
      </div>
    </main>
  );
}
