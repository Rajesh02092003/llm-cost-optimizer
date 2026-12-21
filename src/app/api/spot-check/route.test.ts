import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { POST } from "./route";

vi.mock("server-only", () => ({}));
const reserve = vi.hoisted(() => vi.fn());
vi.mock("@upstash/redis", () => ({ Redis: class { eval = reserve; } }));
const send = vi.fn();
const origin = "https://example.invalid";
const workload = { provider: "groq", model: "openai/gpt-oss-120b", monthlyRequests: "500",
  inputTokens: "100", outputTokens: "20", repeatedPrefixShare: "0", batchProcessingShare: "0",
  qualityRequirement: "cheapest-that-works", taskType: "classification" };
function run(prompt = "Classify this", row = workload, site = origin) {
  return POST(new Request(origin + "/api/spot-check", { method: "POST",
    headers: { origin: site, "x-real-ip": "127.0.0.1" }, body: JSON.stringify({ workload: row, prompt }) }));
}
beforeEach(() => {
  vi.stubEnv("APP_BASE_URL", origin);
  vi.stubEnv("VERCEL", "");
  vi.stubEnv("GROQ_API_KEY", "fake");
  vi.stubEnv("UPSTASH_REDIS_REST_URL", origin);
  vi.stubEnv("UPSTASH_REDIS_REST_TOKEN", "fake");
  reserve.mockReset().mockResolvedValue(1);
  send.mockReset().mockImplementation((url, init) => {
    const { model } = JSON.parse(init.body);
    return Response.json({ model, choices: [{ message: { content: model, reasoning: "private" } }] });
  });
  vi.stubGlobal("fetch", send);
});
afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); });

it("reserves each Groq model before sending the same bounded prompt", async () => {
  const res = await run();
  expect(res.status).toBe(200);
  const { answers } = await res.json();
  expect(answers.map((a: {text:string}) => a.text)).toEqual([workload.model, "openai/gpt-oss-20b"]);
  expect(JSON.stringify(answers)).not.toContain("private");
  expect(reserve.mock.calls.map(c => c[2])).toEqual([[3600,4,437,172800,50000],[3600,4,225,172800,50000]]);
  for (const [i, call] of send.mock.calls.entries()) {
    expect(reserve.mock.calls[i][1][1]).toMatch(/^intake:budget:/);
    expect(reserve.mock.invocationCallOrder[i]).toBeLessThan(send.mock.invocationCallOrder[i]);
    expect(JSON.parse(call[1].body)).toMatchObject({ max_completion_tokens: 512,
      messages: [{ role: "user", content: "Classify this" }] });
  }
});

it("blocks invalid prompts, oversized streams, foreign origins and unchanged recommendations before admission", async () => {
  for (const prompt of [" ", "x".repeat(601), " ".repeat(4500) + "x"]) expect((await run(prompt)).status).toBe(400);
  expect((await run("x", workload, "https://other.invalid")).status).toBe(403);
  expect((await run("x", { ...workload, taskType: "agentic" })).status).toBe(422);
  expect(reserve).not.toHaveBeenCalled();
  expect(send).not.toHaveBeenCalled();
});

it("stops after the first answer if the second reservation exceeds budget", async () => {
  reserve.mockResolvedValueOnce(1).mockResolvedValueOnce(-2);
  const res = await run();
  expect(res.status).toBe(429);
  expect(await res.text()).not.toContain(workload.model);
  expect(send).toHaveBeenCalledTimes(1);
});

it("fails closed on rate refusal and admission failure", async () => {
  reserve.mockResolvedValueOnce(-1).mockRejectedValueOnce(new Error());
  expect((await run()).status).toBe(429);
  expect((await run()).status).toBe(503);
  expect(send).not.toHaveBeenCalled();
});

it("never forwards provider errors or mislabelled results", async () => {
  send.mockResolvedValueOnce(new Response("private", {status: 403}))
    .mockResolvedValueOnce(Response.json({model:"other", choices:[{message:{content:"private"}}]}));
  for (let i = 0; i < 2; i++) {
    const res = await run();
    expect(res.status).toBe(503);
    expect(await res.text()).not.toContain("private");
  }
  expect(send).toHaveBeenCalledTimes(2);
});
