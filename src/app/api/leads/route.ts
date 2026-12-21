import { admit, clientAddress } from "../../../lib/lead-rate-limit";
import { leadSchema } from "../../../lib/lead-schema";
import { emailSavedReport, hasReportSigningKey, reportOrigin, saveReport } from "../../../lib/lead-store";
import { calculateReport, type Report } from "../../../lib/report";

const maxBytes = 64 * 1024;

function reply(status: number, body: object) {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

function limited(kind: "ip" | "recipient") {
  const error = kind === "ip"
    ? "This network has reached the limit of 5 report requests per hour. Please try again later."
    : "This email address has reached the limit of 3 report requests per hour. Please try again later.";
  return reply(429, { error, code: kind === "ip" ? "IP_LIMIT" : "RECIPIENT_LIMIT" });
}

// Count streamed bytes even when Content-Length is absent.
async function readSubmission(request: Request) {
  const reader = request.body?.getReader();
  if (!reader) return null;
  const decoder = new TextDecoder("utf-8", { fatal: true });
  let size = 0;
  let text = "";
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > maxBytes) {
        await reader.cancel().catch(() => undefined);
        return "oversized" as const;
      }
      text += decoder.decode(value, { stream: true });
    }
    return leadSchema.safeParse(JSON.parse(text + decoder.decode()));
  } catch {
    return null;
  } finally {
    reader.releaseLock();
  }
}

export async function POST(request: Request) {
  const unavailable = () => reply(503, {
    error: "Report saving is temporarily unavailable. Your estimate is still available.",
  });
  const headers = request.headers;
  if (headers.get("content-type")?.split(";")[0].trim().toLowerCase() !== "application/json") {
    return reply(415, { error: "Expected a JSON submission." });
  }
  try {
    if (headers.get("origin") !== reportOrigin()) {
      return reply(403, { error: "Submit from the report page." });
    }
    // A configuration failure cannot have committed a report. Don't consume
    // either submission quota while the server cannot sign report links.
    if (!hasReportSigningKey()) {
      console.error("[leads] Invalid REPORT_SIGNING_SECRET configuration. Save not attempted.");
      return reply(503, { code: "SAVE_UNAVAILABLE", error: "Report saving is not configured. Your estimate is still available." });
    }
    if (!await admit("ip", clientAddress(headers))) return limited("ip");
  } catch {
    return unavailable();
  }

  const parsed = await readSubmission(request);
  if (parsed === "oversized") return reply(413, { error: "Report exceeds the 64 KiB limit." });
  if (!parsed?.success) {
    return reply(400, { error: "Check your email and report details. Save 1–50 workloads at a time." });
  }
  const input = parsed.data;
  let report: Report;
  try {
    report = calculateReport(input.workloads);
  } catch {
    return reply(400, { error: "Check the workloads and estimate again before saving." });
  }
  // NUMERIC(14,4) must fit after rounding to four decimal places.
  const { currentTotal, optimizedTotal, annualSavings } = report.summary;
  if (![currentTotal, optimizedTotal, annualSavings].every(value =>
    Number.isFinite(value) && Number(Math.abs(value).toFixed(4)) < 1e10
  )) {
    return reply(422, { error: "These totals exceed the saved report limit." });
  }

  try {
    if (!await admit("recipient", input.email)) return limited("recipient");
  } catch {
    return unavailable();
  }

  let saved: Awaited<ReturnType<typeof saveReport>>;
  try {
    saved = await saveReport(input, report);
  } catch (error) {
    if (error instanceof Error && error.message === "Database request failed (HTTP 409).") {
      return reply(409, { error: "Submission conflict. Generate a fresh estimate before saving again." });
    }
    // Only log known categories. Exceptions can contain submitted data.
    const reason = error instanceof Error ? error.message : "";
    const category = reason === "Database request timed out." ? "timeout"
      : reason === "Invalid report receipt." || reason === "Invalid database response." ? "invalid_receipt"
      : "database_error";
    console.error("[leads] Save unconfirmed:", category);
    return reply(503, { code: "SAVE_UNCONFIRMED", error: "Could not confirm the save. Retry with the same details." });
  }

  // A failure after commit must never appear to the form as a failed save.
  const accepted = await emailSavedReport(saved, input.email, report).catch(() => false);
  const emailStatus = accepted === true ? "accepted" : accepted || "unconfirmed";
  return reply(saved.created ? 201 : 200, { saved: true, emailStatus, reportUrl: saved.reportUrl });
}
