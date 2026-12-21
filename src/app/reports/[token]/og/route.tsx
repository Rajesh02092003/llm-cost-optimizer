import * as React from "react";
import { ImageResponse } from "next/og";
import { readReport } from "../../../../lib/lead-store";
import { savingsLabel } from "../../../../lib/public-report";

const headers = { "Cache-Control": "private, no-store", "Referrer-Policy": "no-referrer" };

export async function GET(_request: Request, context: { params: Promise<{ token: string }> }) {
  const { token } = await context.params;
  const report = await readReport(token).catch(() => undefined);
  if (!report) return new Response(null, { status: report === null ? 404 : 503, headers });
  const card: React.ReactElement = (
    <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between",
      background: "#020617", color: "white", width: "100%", height: "100%", padding: 76 }}>
      <div style={{ fontSize: 44, color: "#5eead4" }}>TokenTuner by Meterline</div>
      <div style={{ fontSize: 78, fontWeight: 700, lineHeight: 1.12 }}>
        {savingsLabel(report.summary.monthlySavings)}
      </div>
      <div style={{ fontSize: 34, color: "#cbd5e1" }}>LLM cost optimization report</div>
    </div>
  );
  return new ImageResponse(card, { width: 1200, height: 630, headers });
}
