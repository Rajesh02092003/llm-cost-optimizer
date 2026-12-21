import { createHash } from "node:crypto";
import { Redis } from "@upstash/redis";
import { z } from "zod";
import { MODEL_PRICING } from "../../../lib/cost_engine";
import { clientAddress } from "../../../lib/lead-rate-limit";
import { readBoundedJson } from "../../../lib/bounded-json";

const catalog = new Set(MODEL_PRICING.map(model => model.id));
const signup = z.object({
  email: z.string().trim().max(254).email().toLowerCase(),
  models: z.array(z.string().refine(id => catalog.has(id))).min(1).max(catalog.size),
}).strict();

const storeOnce = `
local count = redis.call("INCR", KEYS[1])
if count == 1 then redis.call("EXPIRE", KEYS[1], 3600) end
if count > 10 then return -1 end
if redis.call("SET", KEYS[2], ARGV[1], "NX") then return 1 end
return 0
`;

const hash = (value: string) => createHash("sha256").update(value).digest("hex");
const response = (status: number) => Response.json({ saved: status === 200 }, {
  status, headers: { "Cache-Control": "no-store" },
});

export async function POST(request: Request) {
  if (request.headers.get("sec-fetch-site") === "cross-site" ||
      request.headers.get("content-type")?.split(";")[0].trim() !== "application/json") {
    return response(403);
  }
  if (Number(request.headers.get("content-length")) > 4096) return response(413);
  const body = await readBoundedJson(request, 4096).catch(() => null);
  if (body === undefined) return response(413);
  const parsed = signup.safeParse(body);
  if (!parsed.success) return response(400);

  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) return response(503);

  const record = JSON.stringify({
    email: parsed.data.email,
    models: [...new Set(parsed.data.models)].sort(),
  });
  try {
    const ip = clientAddress(request.headers);
    const redis = new Redis({ url, token, retry: false, signal: AbortSignal.timeout(5000) });
    const result = await redis.eval(storeOnce,
      ["price-drop:rate:" + hash(ip), "price-drop:stack:" + hash(record)], [record]);
    if (result === -1) return response(429);
    // Do not reveal which email addresses are registered.
    return response(result === 1 || result === 0 ? 200 : 503);
  } catch {
    return response(503);
  }
}
