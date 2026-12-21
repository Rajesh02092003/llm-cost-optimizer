import "server-only";
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { z } from "zod";
import { databaseRequest } from "./database";
import { sendReportEmail } from "./email";
import { claimEmail } from "./lead-rate-limit";
import type { LeadSubmission } from "./lead-schema";
import type { Report } from "./report";
import { publicSnapshot } from "./public-report";

const hash = (token: string) => createHash("sha256").update(token).digest("hex");
const status = z.enum(["pending", "sent", "failed"]);
const receipt = z.object({ report_id: z.uuid(), email_status: status, created: z.boolean() });

export function reportOrigin() {
  const url = new URL(process.env.APP_BASE_URL ?? "");
  const local = url.origin === "http://localhost:3000" && process.env.NODE_ENV !== "production";
  if ((!local && url.protocol !== "https:") || url.href !== url.origin + "/") {
    throw new Error("Invalid report origin.");
  }
  return url.origin;
}

export function hasReportSigningKey(): boolean {
  const secret = process.env.REPORT_SIGNING_SECRET;
  return !!secret && secret.trim().length >= 32 && new Set(secret).size >= 12 && secret.trim() === secret;
}

function sign(id: string) {
  const secret = process.env.REPORT_SIGNING_SECRET;
  if (!secret || !hasReportSigningKey()) {
    throw new Error("Invalid report signing configuration.");
  }
  return createHmac("sha256", secret).update("report:v1:" + id).digest("hex");
}

export async function saveReport(input: LeadSubmission, report: Report) {
  // Reconstruct the same private URL after an ambiguous commit. Store only its hash.
  const token = sign(input.submissionId);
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
        workloads: input.workloads,
        results: { ...report, results: report.results.map((row, i) => ({
          ...row, workload: input.workloads[i],
        })) },
        current_monthly_cost: currentTotal, optimized_monthly_cost: optimizedTotal,
        annual_savings: annualSavings, pricing_version: report.promotion ? "v1-flash-promo" : "v1-flash-standard",
      },
    },
  });
  const confirmation = receipt.safeParse(result);
  if (!confirmation.success) throw new Error("Invalid report receipt.");
  return { ...confirmation.data, reportUrl };
}

// "sent" records provider acceptance only. Leave ambiguous outcomes pending.
// Never overwrite a successful receipt with a later failed attempt.
export async function emailSavedReport(saved: Awaited<ReturnType<typeof saveReport>>, to: string, report: Report) {
  if (saved.email_status === "sent") return true;
  if (!await claimEmail(saved.report_id)) return false;
  const filter = { id: "eq." + saved.report_id };
  if (!saved.created) {
    const rows = await databaseRequest("reports", {
      query: new URLSearchParams({ ...filter, select: "email_status,created_at" }),
    });
    const [row] = z.tuple([z.object({ email_status: status, created_at: z.string() })]).parse(rows);
    if (row.email_status === "sent") return true;
    // Never replay an ambiguous send outside Resend's 24-hour idempotency window.
    const age = Date.now() - Date.parse(row.created_at);
    if (!Number.isFinite(age) || age > 23 * 3600_000) return "expired" as const;
    if (row.email_status === "failed") {
      await databaseRequest("reports", {
        method: "PATCH", query: new URLSearchParams({ ...filter, email_status: "eq.failed" }),
        body: { email_status: "pending" },
      });
    }
  }
  const { currentTotal, optimizedTotal, monthlySavings } = report.summary;
  let message;
  try {
    message = await sendReportEmail({
      to, reportId: saved.report_id, reportUrl: saved.reportUrl,
      currentMonthlyCost: currentTotal, optimizedMonthlyCost: optimizedTotal, monthlySavings,
    });
  } catch (error) {
    if (error instanceof Error && /^Email provider returned HTTP (400|401|403|422)\.$/.test(error.message)) {
      await databaseRequest("reports", {
        method: "PATCH", query: new URLSearchParams({ ...filter, email_status: "neq.sent" }),
        body: { email_status: "failed" },
      });
      return "rejected" as const;
    }
    return false;
  }
  await databaseRequest("reports", {
    method: "PATCH", query: new URLSearchParams(filter),
    body: { email_status: "sent", email_provider_id: message.id },
  });
  return true;
}

export async function readReport(token: string) {
  if (!/^[a-f0-9]{64}$/.test(token)) return null;
  const rows = await databaseRequest("reports", {
    query: new URLSearchParams({ select: "results,idempotency_key", access_token_hash: "eq." + hash(token), limit: "1" }),
  });
  // Only the privileged writer creates v1 snapshots. Do not fetch lead data.
  const row = Array.isArray(rows) ? rows[0] : null;
  if (!row || typeof row.idempotency_key !== "string" ||
      !timingSafeEqual(Buffer.from(sign(row.idempotency_key)), Buffer.from(token))) return null;
  const parsed = publicSnapshot.safeParse(row.results);
  return parsed.success ? parsed.data : null;
}
