import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { POST } from "./route";
vi.mock("server-only", () => ({}));

const store = vi.hoisted(() => vi.fn());
vi.mock("@upstash/redis", () => ({ Redis: class { eval = store; } }));
const email = "Test@example.com";
const models = ["deepseek-flash", "gpt-6-luna"];
function submit(data: unknown = { email, models }, site = "same-origin") {
  return POST(new Request("http://localhost/api/price-drop", {
    method: "POST", headers: {"Content-Type": "application/json", "Sec-Fetch-Site": site, "x-real-ip": "192.0.2.1"},
    body: JSON.stringify(data),
  }));
}

beforeEach(() => {
  vi.stubEnv("VERCEL", "");
  vi.stubEnv("UPSTASH_REDIS_REST_URL", "https://example.invalid");
  vi.stubEnv("UPSTASH_REDIS_REST_TOKEN", "test-only");
  store.mockReset();
});
afterEach(() => vi.unstubAllEnvs());

it("deduplicates normalized email and sorted stack without leaking membership", async () => {
  store.mockResolvedValueOnce(1).mockResolvedValueOnce(0);
  const a = await submit();
  const b = await submit({email: email.toLowerCase(), models: [models[1], ...models]});
  expect(a.status).toBe(200);
  expect(b.status).toBe(200);
  expect(await a.json()).toEqual({saved:true});
  expect(await b.json()).toEqual({saved:true});
  expect(store.mock.calls[0][1]).toEqual(store.mock.calls[1][1]);
  expect(store.mock.calls[0][1].join()).not.toContain("@");
  expect(JSON.parse(store.mock.calls[0][2][0])).toEqual({email:email.toLowerCase(),models});
  expect(store.mock.calls[0][0]).toContain('"NX"');
});

it.each([{email:"invalid",models}, {email,models:[]}, {email,models:["fake"]}, {email,models,volume:1}])("validates the signup payload", async data => {
  expect((await submit(data)).status).toBe(400);
  expect(store).not.toHaveBeenCalled();
});

it("rejects cross-site form attempts", async () => {
  expect((await submit(undefined, "cross-site")).status).toBe(403);
  expect(store).not.toHaveBeenCalled();
});

it("does not confirm unconfigured or failed storage", async () => {
  store.mockRejectedValueOnce(new Error("private"));
  expect((await submit()).status).toBe(503);
  store.mockResolvedValueOnce(null);
  expect((await submit()).status).toBe(503);
  vi.stubEnv("UPSTASH_REDIS_REST_TOKEN", "");
  expect((await submit()).status).toBe(503);
  expect(store).toHaveBeenCalledTimes(2);
});

it("enforces signup rate limits", async () => {
  store.mockResolvedValue(-1);
  expect((await submit()).status).toBe(429);
});

it("rejects oversized signup bodies without a length header", async () => {
  expect((await submit({ email, models, extra: "a".repeat(4096) })).status).toBe(413);
  expect(store).not.toHaveBeenCalled();
});
