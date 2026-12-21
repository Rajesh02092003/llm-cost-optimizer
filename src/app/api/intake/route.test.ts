import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { POST } from "./route";
vi.mock("server-only", () => ({}));

vi.mock("@/lib/intake-schema", () => import("../../../lib/intake-schema"));
vi.mock("@/lib/intake-prompt", () => import("../../../lib/intake-prompt"));

const description = "We use OpenAI for 10000 customer support requests per month.";
const request = () => POST(new NextRequest("http://localhost/api/intake", {
  method: "POST", headers: { "x-real-ip": "192.0.2.1" }, body: JSON.stringify({ description }),
}));
const reserve = vi.hoisted(() => vi.fn());
vi.mock("@upstash/redis", () => ({ Redis: class { eval = reserve; } }));
const send = vi.fn();

beforeEach(() => {
  vi.stubEnv("VERCEL", "");
  vi.stubEnv("GROQ_API_KEY", "test-only");
  vi.stubEnv("UPSTASH_REDIS_REST_URL", "https://example.invalid");
  vi.stubEnv("UPSTASH_REDIS_REST_TOKEN", "test-only");
  reserve.mockReset().mockResolvedValue(1);
  vi.stubGlobal("fetch", send);
  vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => {
  send.mockReset();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

function completion(content: string) {
  send.mockResolvedValue(Response.json({ choices: [{ message: { content } }] }));
}

it("forwards the description and preserves inferred fields in a structured result", async () => {
  const draft = Object.fromEntries(Object.entries({
    provider: "openai", model: "", monthlyRequests: "10000",
    inputTokens: "", outputTokens: "", taskType: "chat", qualityRequirement: "",
    repeatedPrefixShare: "", batchProcessingShare: "",
  }).map(([key, value]) => [key, { value, inferred: key === "taskType" }]));
  completion(JSON.stringify({ workloads: [draft] }));
  const response = await request();
  expect(response.status).toBe(200);
  expect(JSON.parse(send.mock.calls[0][1].body).messages[1].content).toBe(description);
  expect(await response.json()).toEqual({ workloads: [draft] });
  const fields = JSON.parse(send.mock.calls[0][1].body).response_format.json_schema.schema.properties.workloads.items;
  expect(fields.required).toEqual(Object.keys(draft));
  expect(Object.keys(fields.properties)).toEqual(Object.keys(draft));
  expect(reserve.mock.calls[0][2]).toEqual([3600, 10, 228, 172800, 50000]);
});

it.each([
  ["{", 502, "invalid JSON"],
  ['{"workloads":[{}]}', 422, "validation"],
] as const)("rejects malformed output %s", async (content, status, message) => {
  completion(content);
  const response = await request();
  expect(response.status).toBe(status);
  expect((await response.json()).error).toContain(message);
});

it("handles an upstream error without returning its body", async () => {
  send.mockResolvedValue(new Response("internal detail", { status: 500 }));
  const response = await request();
  expect(response.status).toBe(502);
  expect(await response.text()).not.toContain("internal detail");
});

it("reports a timeout after 20 seconds", async () => {
  vi.useFakeTimers();
  try {
    send.mockImplementation((_url, { signal }) => new Promise((_, reject) => {
      signal.addEventListener("abort", () => reject(signal.reason));
    }));
    const pending = request();
    await vi.advanceTimersByTimeAsync(20000);
    const response = await pending;
    expect(response.status).toBe(504);
    expect((await response.json()).error).toContain("timed out");
  } finally {
    vi.useRealTimers();
  }
});

it("returns unavailable without calling the provider when unconfigured", async () => {
  vi.stubEnv("GROQ_API_KEY", "");
  expect((await request()).status).toBe(503);
  expect(send).not.toHaveBeenCalled();
});

it.each([[-1, 429], [-2, 429], [null, 503]])("blocks calls on limit response %s", async (value, status) => {
  reserve.mockResolvedValue(value);
  expect((await request()).status).toBe(status);
  expect(send).not.toHaveBeenCalled();
});

it("rejects a tenth workload field", async () => {
  const entry = { value: "", inferred: false };
  completion(JSON.stringify({ workloads: [{
    provider: entry, model: entry, monthlyRequests: entry, inputTokens: entry,
    outputTokens: entry, taskType: entry, qualityRequirement: entry,
    repeatedPrefixShare: entry, batchProcessingShare: entry, easyRequestShare: entry,
  }] }));
  expect((await request()).status).toBe(422);
});

it("uses the documented Groq strict schema with bounded completion", async () => {
  completion("{}");
  await request();
  const [url, init] = send.mock.calls[0];
  const body = JSON.parse(init.body);
  expect(url).toBe("https://api.groq.com/openai/v1/chat/completions");
  expect(body.model).toBe("openai/gpt-oss-20b");
  expect(body.max_completion_tokens).toBe(1200);
  expect(body.response_format.json_schema.strict).toBe(true);
  expect(body.messages.map((m: {role: string}) => m.role)).toEqual(["system", "user"]);
  expect(init.redirect).toBe("error");
});

it.each([true, "1", -3, {}, undefined])("denies ambiguous reservation %j", async value => {
  reserve.mockResolvedValue(value);
  expect((await request()).status).toBe(503);
  expect(send).not.toHaveBeenCalled();
});

it("fails closed on Redis outage without exposing internal errors", async () => {
  reserve.mockRejectedValue(new Error("private detail"));
  const result = await request();
  expect(result.status).toBe(503);
  expect(await result.text()).not.toContain("private detail");
  expect(send).not.toHaveBeenCalled();
});

it("rejects missing Redis configuration", async () => {
  vi.stubEnv("UPSTASH_REDIS_REST_URL", "");
  expect((await request()).status).toBe(503);
  expect(send).not.toHaveBeenCalled();
});

it("allows only one concurrent caller through the final daily slot with atomic Redis mocked", async () => {
  let spent = 218 * 228;
  reserve.mockImplementation(async (_script, _keys, args) => {
    await Promise.resolve();
    if (spent + args[2] > args[4]) return -2;
    spent += args[2];
    return 1;
  });
  send.mockResolvedValue(new Response("unavailable", { status: 503 }));
  const responses = await Promise.all(Array.from({length: 8}, request));
  expect(responses.filter(r => r.status === 429)).toHaveLength(7);
  expect(send).toHaveBeenCalledTimes(1);
  expect(spent).toBe(49932);
  expect(reserve).toHaveBeenCalledTimes(8);
});

it("changes UTC keys and rejects a reservation that straddles midnight", async () => {
  vi.useFakeTimers();
  try {
    vi.setSystemTime(new Date("2026-12-20T23:59:59Z"));
    reserve.mockImplementationOnce(() => {
      vi.setSystemTime(new Date("2026-12-21T00:00:01Z"));
      return 1;
    });
    expect((await request()).status).toBe(503);
    expect(send).not.toHaveBeenCalled();
    completion("{}");
    await request();
    expect(reserve.mock.calls.map(call => call[1][1])).toEqual([
      "intake:budget:2026-12-20", "intake:budget:2026-12-21",
    ]);
  } finally { vi.useRealTimers(); }
});

it("times out a stalled body after headers arrive", async () => {
  vi.useFakeTimers();
  try {
    send.mockImplementation((_url, {signal}) => ({
      ok: true, json: () => new Promise((_, reject) => {
        signal.addEventListener("abort", () => reject(signal.reason));
      }),
    }));
    const pending = request();
    await vi.advanceTimersByTimeAsync(20000);
    expect((await pending).status).toBe(504);
  } finally { vi.useRealTimers(); }
});

it.each(["not JSON", "null", "{}"])("rejects malformed provider envelope %s", async body => {
  send.mockResolvedValue(new Response(body));
  expect((await request()).status).toBe(502);
  expect(reserve).toHaveBeenCalledTimes(1);
});

it("refuses an untrusted forwarded address before any debit", async () => {
  const req = new NextRequest("http://localhost/api/intake", {
    method: "POST", headers: { "x-forwarded-for": "192.0.2.12" }, body: JSON.stringify({ description }),
  });
  expect((await POST(req)).status).toBe(503);
  expect(reserve).not.toHaveBeenCalled();
  expect(send).not.toHaveBeenCalled();
});

it("bounds the entire streamed body before AI admission", async () => {
  const req = new NextRequest("http://localhost/api/intake", {
    method: "POST", headers: { "x-real-ip": "192.0.2.1" },
    body: JSON.stringify({ description, extra: "a".repeat(32768) }),
  });
  expect((await POST(req)).status).toBe(413);
  expect(reserve).not.toHaveBeenCalled();
});

it("rejects oversized input before admission", async () => {
  const req = new NextRequest("http://localhost/api/intake", {
    method: "POST", body: JSON.stringify({description: "a".repeat(4001)}),
  });
  expect((await POST(req)).status).toBe(400);
  expect(reserve).not.toHaveBeenCalled();
  expect(send).not.toHaveBeenCalled();
});
