import { createHash } from "node:crypto";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { POST } from "../app/api/leads/route";
import { GET } from "../app/reports/[token]/og/route";
import { readReport } from "./lead-store";
import { reportMetadata } from "./public-report";

// Exercise the real HTTP clients. No request can leave this process.
vi.mock("server-only", () => ({}));
const redis = vi.hoisted(() => ({ eval: vi.fn(), set: vi.fn() }));
vi.mock("@upstash/redis", () => ({ Redis: class { eval = redis.eval; set = redis.set; } }));
const http = vi.fn<typeof fetch>();
const origin = "https://app.example.org";
const submissionId = "6114ec81-5322-46c4-9b99-628392cec218";
const receipt = { report_id: "2628d191-a676-484e-96e8-733d338285ea", created: true, email_status: "pending" };
const workload = {
  provider: "openai", model: "gpt-6.3-astra", taskType: "chat", qualityRequirement: "good-enough",
  monthlyRequests: "10000", inputTokens: "1000", outputTokens: "500", repeatedPrefixShare: "30", batchProcessingShare: "20",
};
function post() {
  return POST(new Request(origin + "/api/leads", {
    method: "POST", headers: { origin, "content-type": "application/json", "x-real-ip": "192.0.2.7" },
    body: JSON.stringify({ submissionId, email: "synthetic@example.org", companyName: "ExcludedCo",
      role: "ExcludedRole", workloads: [workload, { ...workload, monthlyRequests: "1" }] }),
  }));
}
const body = (index: number) => JSON.parse(String(http.mock.calls[index][1]?.body));
const url = (index: number) => new URL(String(http.mock.calls[index][0]));
const previous = (age = 0) => Response.json([{ email_status: "pending", created_at: new Date(Date.now() - age).toISOString() }]);
const replay = () => Response.json({ ...receipt, created: false });
const empty = () => new Response(null, { status: 204 });

beforeEach(() => {
  vi.resetAllMocks();
  vi.stubGlobal("fetch", http);
  http.mockRejectedValue(new Error("Unexpected transport request"));
  redis.eval.mockResolvedValue(1);
  redis.set.mockResolvedValue("OK");
  for (const [name, value] of Object.entries({
    APP_BASE_URL: origin, VERCEL: "", SUPABASE_URL: "https://database.invalid",
    SUPABASE_SECRET_KEY: "fake-db", RESEND_API_KEY: "fake-mail", EMAIL_FROM: "sender@example.org",
    REPORT_SIGNING_SECRET: "synthetic-only-abcdefghijklmnopqrstuvwxyz-123456",
    UPSTASH_REDIS_REST_URL: "https://redis.invalid", UPSTASH_REDIS_REST_TOKEN: "fake-redis",
  })) vi.stubEnv(name, value);
});
afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); vi.unstubAllEnvs(); });

it("serializes one atomic RPC, emails the resulting URL and patches only its report", async () => {
  http.mockResolvedValueOnce(Response.json(receipt)).mockResolvedValueOnce(Response.json({ id: "mail-id" }))
    .mockResolvedValueOnce(empty());
  const response = await post();
  const result = await response.json();
  expect(response.status).toBe(201);
  expect(result.emailStatus).toBe("accepted");
  expect(http.mock.calls.map(([target, options]) => [String(target).split("?")[0], options?.method])).toEqual([
    ["https://database.invalid/rest/v1/rpc/save_lead_and_report", "POST"],
    ["https://api.resend.com/emails", "POST"], ["https://database.invalid/rest/v1/reports", "PATCH"],
  ]);
  expect(body(0).p_report.current_monthly_cost).toBeCloseTo(280.028);
  expect(body(0).p_report.workloads).toHaveLength(2);
  expect(body(1).html).toContain(result.reportUrl);
  expect(body(1).text).toContain(result.reportUrl);
  expect(new Headers(http.mock.calls[1][1]?.headers).get("Idempotency-Key")).toBe("saved-report/" + receipt.report_id);
  expect(url(2).searchParams.get("id")).toBe("eq." + receipt.report_id);
  expect(body(2)).toEqual({ email_status: "sent", email_provider_id: "mail-id" });
  expect(Object.keys(result).sort()).toEqual(["emailStatus", "reportUrl", "saved"]);
});

it.each([409, 503])("sanitizes a database HTTP %i and stops before email", async status => {
  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  http.mockResolvedValueOnce(new Response("private-diagnostic", { status }));
  const response = await post();
  expect(response.status).toBe(status);
  expect(await response.text() + JSON.stringify(log.mock.calls)).not.toContain("private-diagnostic");
  expect(http).toHaveBeenCalledTimes(1);
});

it("recovers from an unreadable successful RPC response and respects a concurrent sent update", async () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  http.mockResolvedValueOnce(new Response("{")).mockResolvedValueOnce(replay())
    .mockResolvedValueOnce(Response.json([{ email_status: "sent", created_at: new Date().toISOString() }]));
  expect(await (await post()).json()).toMatchObject({ code: "SAVE_UNCONFIRMED" });
  expect(await (await post()).json()).toMatchObject({ saved: true, emailStatus: "accepted" });
  expect(body(0)).toEqual(body(1));
  expect(http.mock.calls.map(call => call[1]?.method)).toEqual(["POST", "POST", "GET"]);
});

it("reuses identical email content and provider key after a lost status update", async () => {
  http.mockResolvedValueOnce(Response.json(receipt)).mockResolvedValueOnce(Response.json({ id: "mail-id" }))
    .mockRejectedValueOnce(new Error("network")).mockResolvedValueOnce(replay()).mockResolvedValueOnce(previous())
    .mockResolvedValueOnce(Response.json({ id: "mail-id" })).mockResolvedValueOnce(empty());
  const first = await (await post()).json();
  expect(first.emailStatus).toBe("unconfirmed");
  expect(await (await post()).json()).toMatchObject({ emailStatus: "accepted", reportUrl: first.reportUrl });
  expect(body(1)).toEqual(body(5));
  expect(http.mock.calls[1][1]?.headers).toEqual(http.mock.calls[5][1]?.headers);
});

it("does not replay a pending send outside the safe retry window", async () => {
  http.mockResolvedValueOnce(replay()).mockResolvedValueOnce(previous(24 * 3600_000));
  expect(await (await post()).json()).toMatchObject({ saved: true, emailStatus: "expired" });
  expect(http).toHaveBeenCalledTimes(2);
});

it.each([403, 429, 500, 200])("does not claim acceptance on a Resend %i without a valid receipt", async status => {
  http.mockResolvedValueOnce(Response.json(receipt))
    .mockResolvedValueOnce(Response.json({ message: "private-diagnostic" }, { status })).mockResolvedValueOnce(empty());
  const result = await (await post()).json();
  expect(result.emailStatus).toBe(status === 403 ? "rejected" : "unconfirmed");
  expect(JSON.stringify(result)).not.toContain("private-diagnostic");
  if (status === 403) expect(body(2)).toEqual({ email_status: "failed" });
  else expect(http).toHaveBeenCalledTimes(2);
});

it("fails closed on recipient Redis outage and preserves a save on a mail claim outage", async () => {
  redis.eval.mockResolvedValueOnce(1).mockRejectedValueOnce(new Error());
  expect((await post()).status).toBe(503);
  expect(http).not.toHaveBeenCalled();
  http.mockResolvedValueOnce(Response.json(receipt));
  redis.set.mockRejectedValueOnce(new Error());
  expect(await (await post()).json()).toMatchObject({ saved: true, emailStatus: "unconfirmed" });
  expect(http).toHaveBeenCalledTimes(1);
});

it("validates the signed link, filters nested identity fields and renders a real 1200x630 PNG", async () => {
  http.mockResolvedValueOnce(Response.json(receipt));
  redis.set.mockResolvedValueOnce(null);
  const { reportUrl } = await (await post()).json();
  const token = new URL(reportUrl).pathname.split("/").pop()!;
  const snapshot = body(0).p_report.results;
  Object.assign(snapshot.results[0].workload, body(0).p_lead, { lead_id: receipt.report_id });
  snapshot.results[0].current.name = "ExcludedCo";
  snapshot.summary.monthlySavings = -12.34;
  const rows = [{ results: snapshot, idempotency_key: submissionId }];
  http.mockImplementation(async target => {
    // Next's renderer probes local WASM via fetch before falling back to disk.
    if (String(target).startsWith("https://database.invalid/rest/v1/reports?")) return Response.json(rows);
    throw new TypeError("Offline renderer");
  });
  expect(await readReport("invalid")).toBeNull();
  expect(http).toHaveBeenCalledTimes(1);
  expect(await readReport((token[0] === "0" ? "1" : "0") + token.slice(1))).toBeNull();
  const report = await readReport(token);
  expect(url(2).searchParams.get("select")).toBe("results,idempotency_key");
  expect(url(2).searchParams.get("access_token_hash")).toBe("eq." + createHash("sha256").update(token).digest("hex"));
  expect(report?.results[0].current).toBe("GPT-6.3 Astra");
  const meta = reportMetadata(reportUrl, report!.summary.monthlySavings);
  expect(meta.alternates?.canonical).toBe(reportUrl);
  expect(meta.openGraph).toMatchObject({ url: reportUrl, type: "website", images: [{ url: reportUrl + "/og", width: 1200, height: 630 }] });
  expect(meta.twitter).toMatchObject({ card: "summary_large_image", title: meta.title, description: meta.description });
  expect(meta.title).toContain("$12.34 more per month");
  const serialized = JSON.stringify({ report, meta });
  for (const field of ["ExcludedCo", "ExcludedRole", "synthetic@", receipt.report_id, submissionId, "lead_id"]) {
    expect(serialized).not.toContain(field);
  }
  const image = await GET(new Request(reportUrl + "/og"), { params: Promise.resolve({ token }) });
  expect(image.headers.get("content-type")).toContain("image/png");
  const bytes = Buffer.from(await image.arrayBuffer());
  expect(bytes.subarray(0, 8).toString("hex")).toBe("89504e470d0a1a0a");
  expect([bytes.readUInt32BE(16), bytes.readUInt32BE(20)]).toEqual([1200, 630]);
}, 15000);
