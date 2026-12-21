import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { POST as manage } from "../app/api/alerts/route";
import { POST as run } from "../app/api/alerts/run/route";
import { authorizedId, managementToken } from "./alert-token";
import { sendReportEmail } from "./email";
import { snapshot, impact } from "./price-alerts";
import { MODEL_PRICING } from "./cost_engine";

vi.mock("server-only", () => ({}));
const { read, db } = vi.hoisted(() => ({ read: vi.fn(), db: vi.fn() }));
vi.mock("./database", () => ({ databaseRequest: db }));
// Simulate Redis storage and conditional writes, not an execution test of Redis Lua.
let stored: string | null, due: string | null;
vi.mock("@upstash/redis", () => ({ Redis: class {
  get = read;
  async eval(lua: string, keys: string[], args: string[]) {
    if (lua.includes("ZRANGEBYSCORE")) { const next = due; due = null; return next; }
    if (lua.includes("ZREM")) { stored = "revoked"; due = null; return 1; }
    if (lua.includes("ZADD")) {
      if (stored === "revoked") return 0;
      stored ??= args[0]; due = args[2]; return 1;
    }
    if (stored !== args[0]) return 0;
    stored = args[1]; return 1;
  }
} }));
const id = "a7c52356-d70f-4249-aa73-2f2a5c040e95";
const origin = "https://example.invalid";
const email = "owner@example.invalid";
const secret = "x".repeat(40);
const workloads: Parameters<typeof snapshot>[0] = [{ model: "openai/gpt-oss-120b", provider: "groq", monthlyRequests: "100000",
  inputTokens: "1000", outputTokens: "500", taskType: "classification",
  qualityRequirement: "cheapest-that-works", repeatedPrefixShare: "0", batchProcessingShare: "0" }];
const model = MODEL_PRICING.find(m => m.id === workloads[0].model)!;
const original = model.input;
const mail = vi.fn();
const token = () => managementToken(id, email);
const change = (action = "subscribe", auth = token(), site = origin) =>
  manage(new Request(origin, { method: "POST", headers: { origin: site, authorization: "Bearer " + auth,
    "x-alert-action": action } }));
const tick = (key = secret) => run(new Request(origin, { method: "POST", headers: { authorization: "Bearer " + key } }));
beforeEach(() => {
  stored = due = null;
  vi.resetAllMocks();
  for (const [name, value] of Object.entries({ PRICE_ALERTS_ENABLED: "true", CRON_SECRET: secret,
    APP_BASE_URL: origin, REPORT_SIGNING_SECRET: "0123456789abcdef".repeat(4),
    UPSTASH_REDIS_REST_URL: origin, UPSTASH_REDIS_REST_TOKEN: "fake",
    EMAIL_FROM: email, RESEND_API_KEY: "fake" })) vi.stubEnv(name, value);
  read.mockImplementation(async () => stored);
  db.mockResolvedValue([{ workloads, leads: { email } }]);
  mail.mockImplementation(async () => Response.json({ id: "accepted" }));
  vi.stubGlobal("fetch", mail);
});
afterEach(() => { model.input = original; vi.unstubAllGlobals(); vi.unstubAllEnvs(); });

it("puts the management capability only in the private report email without opting in", async () => {
  await sendReportEmail({ to: email, reportId: id, reportUrl: origin + "/reports/example",
    currentMonthlyCost: 10, optimizedMonthlyCost: 4, monthlySavings: 6 });
  const body = JSON.parse(mail.mock.calls[0][1].body);
  expect(body.text).toContain("/alerts#" + token());
  expect(body.html).toContain("/alerts#" + token());
  expect(authorizedId(token())).toBe(id);
  expect(stored).toBeNull();
});

it("rejects other origins, tampering, public report tokens and changed recipients", async () => {
  expect((await change("subscribe", token(), "https://foreign.invalid")).status).toBe(403);
  expect((await change("subscribe", token().replace(/^a/, "b"))).status).toBe(403);
  expect((await change("subscribe", "a".repeat(64))).status).toBe(403);
  expect(db).not.toHaveBeenCalled();
  expect((await change("subscribe", managementToken(id, "other@example.invalid"))).status).toBe(409);
  expect(stored).toBeNull();
});

it("requires worker authorization and explicit enablement", async () => {
  expect((await tick("wrong")).status).toBe(403);
  vi.stubEnv("PRICE_ALERTS_ENABLED", "false");
  expect((await change()).status).toBe(503);
  expect((await tick()).status).toBe(403);
  expect(db).not.toHaveBeenCalled();
});

it("retains consent baseline, recomputes price impact and suppresses duplicate delivery", async () => {
  expect((await change()).status).toBe(204);
  const baseline = stored;
  expect(baseline).not.toContain(email);
  expect(JSON.parse(stored!).models).toEqual([model.id]);
  await tick();
  expect(mail).not.toHaveBeenCalled();
  model.input += 0.1;
  await change();
  expect(stored).toBe(baseline);
  due = id;
  expect((await tick()).status).toBe(200);
  const body = JSON.parse(mail.mock.calls[0][1].body);
  expect(body.text).toContain("$68.50 → $78.50");
  expect(body.text).toContain("/alerts#" + token());
  expect(body.to).toEqual([email]);
  due = id; await tick();
  expect(mail).toHaveBeenCalledTimes(1);
});

it("suppresses unchanged savings and non-price differences", () => {
  const before = snapshot(workloads);
  expect(impact(before, { ...before, rates: {} })).toBeNull();
  expect(impact(before, { ...before, savings: "10" })).toBeNull();
});

it("leaves report mail and the queue free of subscriptions when disabled", async () => {
  vi.stubEnv("PRICE_ALERTS_ENABLED", "false");
  await sendReportEmail({ to: email, reportId: id, reportUrl: origin + "/reports/example",
    currentMonthlyCost: 10, optimizedMonthlyCost: 4, monthlySavings: 6 });
  expect(mail.mock.calls[0][1].body).not.toContain("/alerts#");
  expect(stored).toBeNull();
});

it("returns safe errors on storage failure or an invalid saved workload", async () => {
  read.mockRejectedValueOnce(new Error("private"));
  const response = await change();
  expect(response.status).toBe(503);
  expect(await response.text()).toBe("");
  db.mockResolvedValueOnce([{ workloads: [], leads: { email } }]);
  expect((await change()).status).toBe(503);
  expect(stored).toBeNull();
  expect(mail).not.toHaveBeenCalled();
});

it("bounds one worker invocation to ten claimed jobs", async () => {
  await change();
  read.mockImplementation(async () => { due = id; return stored; });
  expect(await (await tick()).json()).toEqual({ processed: 10, failed: 0 });
  expect(mail).not.toHaveBeenCalled();
});

it("retries a lost receipt with identical payload and provider key", async () => {
  await change(); model.input += 0.1;
  mail.mockRejectedValueOnce(new Error("timeout"));
  expect((await tick()).status).toBe(503);
  due = id;
  expect((await tick()).status).toBe(200);
  const calls = mail.mock.calls.map(c => c[1]);
  expect(calls[0].headers["Idempotency-Key"]).toMatch(/^price-alert\//);
  expect(calls[1].headers).toEqual(calls[0].headers);
  expect(calls[1].body).toEqual(calls[0].body);
});

it("quarantines an ambiguous notification outside the safe retry window", async () => {
  await change(); model.input += 0.1;
  mail.mockRejectedValueOnce(new Error());
  await tick();
  const state = JSON.parse(stored!);
  state.pending.started -= 24 * 3600000;
  stored = JSON.stringify(state);
  due = id;
  expect((await tick()).status).toBe(503);
  expect(mail).toHaveBeenCalledTimes(1);
});

it("allows revocation while disabled and blocks replay of earlier consent", async () => {
  await change();
  vi.stubEnv("PRICE_ALERTS_ENABLED", "false");
  expect((await change("stop")).status).toBe(204);
  vi.stubEnv("PRICE_ALERTS_ENABLED", "true");
  expect((await change()).status).toBe(409);
  expect(stored).toBe("revoked");
  await tick();
  expect(mail).not.toHaveBeenCalled();
});

it("fails closed on recipient reassignment and suppresses revoked in-flight work", async () => {
  await change(); model.input += 0.1;
  db.mockResolvedValueOnce([{ workloads, leads: { email: "other@example.invalid" } }]);
  expect((await tick()).status).toBe(503);
  due = id;
  read.mockResolvedValueOnce(stored).mockResolvedValueOnce("revoked");
  await tick();
  expect(mail).not.toHaveBeenCalled();
});
