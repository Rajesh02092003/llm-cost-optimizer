import "server-only";
import { createHash, createHmac } from "node:crypto";
import { z } from "zod";
import { databaseRequest } from "./database";
import { sendReportEmail } from "./email";
import { claimEmail } from "./lead-rate-limit";
import type { LeadSubmission } from "./lead-schema";
import type { Report } from "./report";

const hash = (token: string) => createHash("sha256").update(token).digest("hex");
const status = z.enum(["pending", "sent", "failed"]);
const receipt = z.object({ report_id: z.uuid(), email_status: status, created: z.boolean() });

export function reportOrigin() {
  const url = new URL(process.env.APP_BASE_URL ?? "");
  if (url.protocol !== "https:" || url.href !== url.origin + "/") {
    throw new Error("Invalid report origin.");
  }
  return url.origin;
}

export async function saveReport(input: LeadSubmission, report: Report) {
  const secret = process.env.REPORT_SIGNING_SECRET;
  if (!secret || secret.trim().length < 32) throw new Error("Missing report secret.");
  // Reconstruct the same private URL after an ambiguous commit. Store only its hash.
  const token = createHmac("sha256", secret).update("report:v1:" + input.submissionId).digest("hex");
  const reportUrl = reportOrigin() + "/reports/" + token;
  const { currentTotal, optimizedTotal, annualSavings } = report.summary;
  const result = await databaseRequest("rpc/save_lead_and_report", {
    method: "POST",
    body: {
      p_lead: {
        email: input.email, company_name: input.companyName, role: input.role,
        monthly_spend_band: input.monthlySpendBand ?? null,
      },
      p_report: {
        idempotency_key: input.submissionId, access_token_hash: hash(token),
        workloads: input.workloads, results: report,
        current_monthly_cost: currentTotal, optimized_monthly_cost: optimizedTotal,
        annual_savings: annualSavings, pricing_version: report.promotion ? "v1-flash-promo" : "v1-flash-standard",
      },
    },
  });
  return { ...receipt.parse(result), reportUrl };
}

// "sent" records provider acceptance only. Leave ambiguous outcomes pending.
// Never overwrite a successful receipt with a later failed attempt.
export async function emailSavedReport(saved: Awaited<ReturnType<typeof saveReport>>, to: string, report: Report) {
  if (saved.email_status === "sent") return true;
  if (!await claimEmail(saved.report_id)) return false;
  const filter = { id: "eq." + saved.report_id };
  if (!saved.created) {
    const rows = await databaseRequest("reports", {
      query: new URLSearchParams({ ...filter, select: "email_status" }),
    });
    if (z.tuple([z.object({ email_status: status })]).parse(rows)[0].email_status === "sent") return true;
  }
  const { currentTotal, optimizedTotal, monthlySavings } = report.summary;
  let message;
  try {
    message = await sendReportEmail({
      to, reportId: saved.report_id, reportUrl: saved.reportUrl,
      currentMonthlyCost: currentTotal, optimizedMonthlyCost: optimizedTotal, monthlySavings,
    });
  } catch (error) {
    if (error instanceof Error && /^Email provider returned HTTP 4\d\d\.$/.test(error.message)) {
      await databaseRequest("reports", {
        method: "PATCH", query: new URLSearchParams({ ...filter, email_status: "neq.sent" }),
        body: { email_status: "failed" },
      });
    }
    return false;
  }
  await databaseRequest("reports", {
    method: "PATCH", query: new URLSearchParams(filter),
    body: { email_status: "sent", email_provider_id: message.id },
  });
  return true;
}

export async function readReport(token: string): Promise<Report | null> {
  if (!/^[a-f0-9]{64}$/.test(token)) return null;
  const rows = await databaseRequest("reports", {
    query: new URLSearchParams({ select: "results", access_token_hash: "eq." + hash(token), limit: "1" }),
  });
  // Only the privileged writer creates v1 snapshots. Do not fetch lead data.
  const report = Array.isArray(rows) ? rows[0]?.results : null;
  return report?.version === 1 && report.summary && Array.isArray(report.results) ? report : null;
}
