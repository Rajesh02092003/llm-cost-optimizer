import { Suspense } from "react";
import { notFound } from "next/navigation";
import { ReportSummary } from "@/components/CostResults";
import { readReport } from "@/lib/lead-store";

export const metadata = { robots: { index: false, follow: false }, referrer: "no-referrer" } as const;

type Props = { params: Promise<{ token: string }> };

async function SavedReport({ params }: Props) {
  const { token } = await params;
  const report = await readReport(token).catch(() => undefined);
  if (report === undefined) return <p>Report temporarily unavailable. Please try again later.</p>;
  if (!report) notFound();
  return <ReportSummary report={report} />;
}

export default function ReportPage({ params }: Props) {
  return (
    <main className="min-h-screen bg-slate-50 px-3 py-8 [overflow-wrap:anywhere]">
      <div className="mx-auto max-w-5xl">
        <Suspense fallback={<p>Loading saved report…</p>}>
          <SavedReport params={params} />
        </Suspense>
      </div>
    </main>
  );
}
