import "server-only";
import { z } from "zod";

const reportEmail = z.object({
  to: z.string().trim().max(254).email(),
  reportId: z.string().regex(/^[a-zA-Z0-9_-]{1,128}$/),
  reportUrl: z.string().url(),
  currentMonthlyCost: z.number().nonnegative(),
  optimizedMonthlyCost: z.number().nonnegative(),
  monthlySavings: z.number(),
});

const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

// Use the saved snapshot and a server-generated URL on the trusted app origin.
// Reuse the same immutable report ID and payload for retries.
export async function sendReportEmail(
  input: z.input<typeof reportEmail>,
): Promise<{ status: "accepted"; id: string }> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const from = process.env.EMAIL_FROM?.trim();
  if (!apiKey || !from || /[\r\n]/.test(from)) {
    throw new Error("Email configuration is missing or invalid.");
  }

  const parsed = reportEmail.safeParse(input);
  if (!parsed.success) throw new Error("Invalid report email details.");
  const report = parsed.data;
  const url = new URL(report.reportUrl);
  if (url.protocol !== "https:" || url.username || url.password) {
    throw new Error("Invalid saved report URL.");
  }
  const href = url.href.replaceAll("&", "&amp;").replaceAll('"', "&quot;");
  const subject = "Your LLM cost optimization report";
  const summary = [
    `Current monthly spend: ${usd.format(report.currentMonthlyCost)}`,
    `Optimized monthly spend: ${usd.format(report.optimizedMonthlyCost)}`,
    `Estimated monthly savings: ${usd.format(report.monthlySavings)}`,
  ];
  const text = [subject, "", ...summary, "", `View your saved report: ${url.href}`].join("\n");
  const html = `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"></head>
<body style="margin:0;background:#f1f5f9;padding:16px;font:16px/1.6 Arial,sans-serif;color:#172033">
  <div style="max-width:540px;margin:0 auto;background:#fff;padding:24px;border-radius:12px">
    <h1 style="font-size:24px;line-height:1.3;margin:0 0 16px">${subject}</h1>
    <p>Here are the estimates from your saved workloads.</p>
    <p style="background:#f0fdfa;padding:16px;border-radius:8px;overflow-wrap:anywhere">${summary.join("<br>")}</p>
    <a href="${href}" style="display:inline-block;background:#115e59;color:#fff;padding:12px 18px;border-radius:6px;font-weight:bold;text-decoration:none">View saved report</a>
    <p style="font-size:14px;color:#475569">Keep this link private. Anyone with the link may be able to view your report.</p>
  </div>
</body>
</html>`;

  const signal = AbortSignal.timeout(10_000);
  let response: Response;
  let result: unknown;
  try {
    response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        "Idempotency-Key": `saved-report/${report.reportId}`,
      },
      body: JSON.stringify({ from, to: [report.to], subject, html, text }),
      cache: "no-store",
      redirect: "error",
      signal,
    });
    if (response.ok) result = await response.json();
  } catch {
    // A timeout can occur after acceptance. Never expose request or response data.
    throw new Error(signal.aborted
      ? "Email request timed out. Acceptance is unknown."
      : "Could not confirm email acceptance.");
  }

  if (!response.ok) {
    throw new Error(`Email provider returned HTTP ${response.status}.`);
  }
  const receipt = z.object({ id: z.string().trim().min(1) }).safeParse(result);
  if (!receipt.success) throw new Error("Could not confirm email acceptance.");
  return { status: "accepted", id: receipt.data.id };
}
