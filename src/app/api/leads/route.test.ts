import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { createHash } from "node:crypto";
import { POST } from "./route";
import { leadSchema } from "../../../lib/lead-schema";
import { readReport } from "../../../lib/lead-store";
import { reportMetadata, savingsLabel } from "../../../lib/public-report";
import { calculateReport } from "../../../lib/report";
import { NextRequest } from "next/server";
import { proxy } from "../../../proxy";

const { db, send, admit, claim } = vi.hoisted(() => ({
  db: vi.fn(), send: vi.fn(), admit: vi.fn(), claim: vi.fn(),
}));
vi.mock("server-only", () => ({}));
vi.mock("../../../lib/database", () => ({ databaseRequest: db }));
vi.mock("../../../lib/email", () => ({ sendReportEmail: send }));
vi.mock("@upstash/redis", () => ({ Redis: class { eval = admit; set = claim; } }));

const origin = "https://reports.example.org";
const input = {
  submissionId: "432be096-2df4-49bf-9b18-1d5a428a03a1", email: "contact@example.org",
  workloads: [{ provider: "openai", model: "gpt-6.3-astra", taskType: "chat",
    qualityRequirement: "good-enough", monthlyRequests: "10000", inputTokens: "1000",
    outputTokens: "500", repeatedPrefixShare: "30", batchProcessingShare: "20" }],
};
const receipt = { report_id: "a7c52356-d70f-4249-aa73-2f2a5c040e95", created: true, email_status: "pending" };
const post = (data: unknown = input, site = origin, ip = "192.0.2.1") => POST(new Request(origin + "/api/leads", {
  method: "POST", headers: { origin: site, "content-type": "application/json", "x-real-ip": ip }, body: JSON.stringify(data),
}));

beforeEach(() => {
  vi.resetAllMocks();
  vi.stubEnv("APP_BASE_URL", origin);
  vi.stubEnv("REPORT_SIGNING_SECRET", "mock-only-abcdefghijklmnopqrstuvwxyz-1234567890");
  vi.stubEnv("VERCEL", "");
  vi.stubEnv("UPSTASH_REDIS_REST_URL", "https://redis.invalid");
  vi.stubEnv("UPSTASH_REDIS_REST_TOKEN", "mock");
  admit.mockResolvedValue(1);
  claim.mockResolvedValue("OK");
  send.mockResolvedValue({ id: "accepted-message" });
  db.mockResolvedValue(receipt);
});
afterEach(() => { vi.unstubAllEnvs(); vi.restoreAllMocks(); });

it("rejects hexadecimal AI edits before report creation", async () => {
  const data = { ...input, workloads: [{ ...input.workloads[0], inputTokens: "0x100" }] };
  expect(leadSchema.safeParse(data).success).toBe(false);
  expect((await post(data)).status).toBe(400);
  expect(db).not.toHaveBeenCalled();
  expect(send).not.toHaveBeenCalled();
});

it("returns private HTTP 404 before streaming malformed, missing or unavailable reports", async () => {
  db.mockResolvedValueOnce([]).mockRejectedValueOnce(new Error("private failure"));
  for (const token of ["invalid", "a".repeat(64), "b".repeat(64)]) {
    const response = await proxy(new NextRequest(origin + "/reports/" + token));
    expect(response?.status).toBe(404);
    expect(response?.headers.get("cache-control")).toContain("no-store");
    expect(response?.headers.get("x-robots-tag")).toContain("noindex");
    expect(await response?.text()).not.toContain("private failure");
  }
  expect(db).toHaveBeenCalledTimes(2);
});

it("recomputes and saves monthly assumptions and rejects impossible shares", async () => {
  const row = { ...input.workloads[0], inputTokens: "10000", outputTokens: "0",
    repeatedPrefixShare: "100", cacheHitShare: "90", easyRequestShare: "15", cacheHours: "0" };
  expect((await post({ ...input, workloads: [{ ...row, cacheHitShare: "101" }] })).status).toBe(400);
  expect(db).not.toHaveBeenCalled();
  expect((await post({ ...input, workloads: [row] })).status).toBe(201);
  const saved = db.mock.calls[0][1].body.p_report;
  expect(saved.workloads).toEqual([row]);
  expect(saved.optimized_monthly_cost).toBeCloseTo(34);
  expect(saved.results.results[0].calc.cachingSavings).toBeCloseTo(166);
});

it("reports invalid signing configuration before consuming quota or starting a save", async () => {
  vi.stubEnv("REPORT_SIGNING_SECRET", "too-short");
  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  const response = await post();
  expect(response.status).toBe(503);
  expect(await response.json()).toMatchObject({ code: "SAVE_UNAVAILABLE" });
  expect(log).toHaveBeenCalled();
  expect(JSON.stringify(log.mock.calls)).not.toContain("too-short");
  expect(admit).not.toHaveBeenCalled();
  expect(db).not.toHaveBeenCalled();
  expect(send).not.toHaveBeenCalled();
});

it.each(["timeout", "missing receipt", "malformed receipt"])("reuses the exact RPC payload after %s", async failure => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  if (failure === "timeout") db.mockRejectedValueOnce(new Error("Database request timed out."));
  else db.mockResolvedValueOnce(failure === "missing receipt" ? null : { created: true });
  const response = await post();
  expect(response.status).toBe(503);
  expect(await response.json()).toMatchObject({ code: "SAVE_UNCONFIRMED" });
  expect(send).not.toHaveBeenCalled();

  // The first transaction committed, but the caller never received its receipt.
  db.mockResolvedValueOnce({ ...receipt, created: false })
    .mockResolvedValueOnce([{ email_status: "pending", created_at: new Date().toISOString() }]);
  const retry = await post();
  expect(retry.status).toBe(200);
  expect(await retry.json()).toMatchObject({ saved: true, emailStatus: "accepted" });
  expect(db.mock.calls[1]).toEqual(db.mock.calls[0]);
  expect(send).toHaveBeenCalledTimes(1);
});

it("accepts email alone with workloads but rejects bad contact fields and UI IDs", () => {
  expect(leadSchema.parse(input).role).toBeNull();
  for (const extra of [{ email: "" }, { companyName: "a".repeat(121) }, { monthlySpendBand: "invalid" },
    { workloads: [{ ...input.workloads[0], id: 1 }] }, { workloads: Array(51).fill(input.workloads[0]) }]) {
    expect(leadSchema.safeParse({ ...input, ...extra }).success).toBe(false);
  }
});

it("rejects forged totals, foreign origins, invalid models and oversized bodies before storage", async () => {
  expect((await post({ ...input, currentTotal: 1 })).status).toBe(400);
  expect((await post(input, "https://other.example")).status).toBe(403);
  expect((await post({ ...input, workloads: [{ ...input.workloads[0], provider: "groq" }] })).status).toBe(400);
  expect((await post("x".repeat(65537))).status).toBe(413);
  expect(db).not.toHaveBeenCalled();
});

it("fails closed on Redis faults and recipient limits", async () => {
  admit.mockRejectedValueOnce(new Error());
  expect((await post()).status).toBe(503);
  admit.mockResolvedValueOnce(1).mockResolvedValueOnce("4");
  const blocked = await post();
  expect(blocked.status).toBe(429);
  expect(await blocked.json()).toMatchObject({ code: "RECIPIENT_LIMIT" });
  expect(db).not.toHaveBeenCalled();
});

it("saves a first localhost submission without optional fields or proxy headers", async () => {
  const local = "http://localhost:3000";
  vi.stubEnv("NODE_ENV", "development");
  vi.stubEnv("APP_BASE_URL", local);
  const key = "leads:ip:" + createHash("sha256").update("127.0.0.1").digest("hex");
  admit.mockImplementation(async (_script, [bucket]) =>
    bucket === key ? "1" : bucket.startsWith("leads:recipient:") ? 1 : 6);
  expect((await post(input, local, "")).status).toBe(201);
  expect(db.mock.calls[0][1].body.p_lead).toEqual({
    email: input.email, company_name: null, role: null, monthly_spend_band: null,
  });
  expect(send).toHaveBeenCalledTimes(1);
});

it("admits the fifth network and third email attempts but blocks a sixth even for a new email", async () => {
  admit.mockResolvedValueOnce("5").mockResolvedValueOnce(3).mockResolvedValueOnce(6);
  expect((await post({ ...input, companyName: "", role: "", monthlySpendBand: null })).status).toBe(201);
  const response = await post({ ...input, email: "new@example.org" });
  expect(response.status).toBe(429);
  expect(await response.json()).toMatchObject({ code: "IP_LIMIT" });
  expect(admit).toHaveBeenCalledTimes(3);
  expect(send).toHaveBeenCalledTimes(1);
});

it("separates trusted IP buckets and rejects missing production IPs before Redis", async () => {
  vi.stubEnv("NODE_ENV", "production");
  expect((await post(input, origin, "")).status).toBe(503);
  expect(admit).not.toHaveBeenCalled();
  admit.mockResolvedValueOnce(6);
  expect((await post()).status).toBe(429);
  expect((await post(input, origin, "192.0.2.2")).status).toBe(201);
  expect(admit.mock.calls[0][1]).not.toEqual(admit.mock.calls[1][1]);
});

it.each([null, false, 0, -1, "invalid", "1e1", 1.5])("maps invalid Lua count %s to 503", async value => {
  admit.mockResolvedValueOnce(value);
  expect((await post()).status).toBe(503);
  expect(db).not.toHaveBeenCalled();
  expect(send).not.toHaveBeenCalled();
});

it("submits a server snapshot once per RPC and skips email on a sent retry", async () => {
  const first = await (await post()).json();
  const [path, options] = db.mock.calls[0];
  expect(path).toBe("rpc/save_lead_and_report");
  const snapshot = options.body.p_report;
  expect(snapshot.results.results[0].workload).not.toHaveProperty("id");
  expect(snapshot.current_monthly_cost).toBe(calculateReport(input.workloads).summary.currentTotal);
  expect(snapshot.access_token_hash).toBe(createHash("sha256").update(first.reportUrl.split("/").pop()).digest("hex"));
  expect(JSON.stringify(first)).not.toContain(receipt.report_id);
  expect(send.mock.calls[0][0].reportUrl).toBe(first.reportUrl);
  db.mockResolvedValueOnce({ ...receipt, created: false, email_status: "sent" });
  expect(await (await post()).json()).toEqual(first);
  expect(db.mock.calls[2][1].body).toEqual(options.body);
  expect(send).toHaveBeenCalledTimes(1);
});

it("does not send after a persistence error or leak diagnostics", async () => {
  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  db.mockRejectedValueOnce(new Error("sensitive"));
  const response = await post();
  expect(response.status).toBe(503);
  expect(await response.text()).not.toContain("sensitive");
  expect(JSON.stringify(log.mock.calls)).not.toContain("sensitive");
  expect(send).not.toHaveBeenCalled();
});

it("keeps the link after sender rejection and records failed without replacing sent", async () => {
  send.mockRejectedValueOnce(new Error("Email provider returned HTTP 403."));
  expect(await (await post()).json()).toMatchObject({ saved: true, emailStatus: "rejected", reportUrl: expect.any(String) });
  expect(db.mock.calls[1][1].body.email_status).toBe("failed");
  expect(db.mock.calls[1][1].query.get("email_status")).toBe("neq.sent");
});

it("preserves pending on timeout and suppresses a concurrent send", async () => {
  send.mockRejectedValueOnce(new Error("timeout"));
  expect((await (await post()).json()).emailStatus).toBe("unconfirmed");
  expect(db).toHaveBeenCalledTimes(1);
  claim.mockResolvedValueOnce(false);
  await post();
  expect(send).toHaveBeenCalledTimes(1);
});

it("validates the signature even on a database match and strips private fields from public data", async () => {
  const { reportUrl } = await (await post()).json();
  const token = reportUrl.split("/").pop();
  const snapshot = db.mock.calls[0][1].body.p_report.results;
  snapshot.results[0].workload.company_name = "HiddenCorp";
  db.mockResolvedValue([{ idempotency_key: input.submissionId, results: { ...snapshot, email: input.email } }]);
  expect(await readReport("invalid")).toBeNull();
  expect(await readReport("0".repeat(64))).toBeNull();
  const report = await readReport(token);
  expect(report?.results[0].workload.monthlyRequests).toBe(10000);
  const meta = reportMetadata(reportUrl, report!.summary.monthlySavings);
  expect(meta.twitter).toMatchObject({ card: "summary_large_image", images: [reportUrl + "/og"] });
  expect(meta.openGraph?.title).toContain(savingsLabel(report!.summary.monthlySavings));
  expect(JSON.stringify({ report, meta })).not.toMatch(/HiddenCorp|contact@example|idempotency_key/);
  expect(savingsLabel(-2)).toContain("more per month");
});
