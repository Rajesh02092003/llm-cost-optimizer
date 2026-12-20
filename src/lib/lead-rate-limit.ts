import "server-only";
import { Redis } from "@upstash/redis";
import { createHash } from "node:crypto";
import { isIP } from "node:net";

function redis() {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) throw new Error("Lead protection unavailable.");
  return new Redis({ url, token, retry: false, signal: AbortSignal.timeout(5000) });
}

// On other hosts require an ingress that overwrites X-Real-IP. Never use
// the first value of a client-supplied forwarding chain.
export function clientAddress(headers: Headers) {
  const ip = headers.get(process.env.VERCEL ? "x-vercel-forwarded-for" : "x-real-ip")?.trim();
  if (!ip || !isIP(ip)) return "unknown";
  return isIP(ip) === 6 ? new URL("http://[" + ip + "]").hostname : ip;
}

export async function admit(kind: "ip" | "recipient", value: string) {
  const hash = createHash("sha256").update(value).digest("hex");
  const count = await redis().eval<number>(`
    local n = redis.call("INCR", KEYS[1])
    if n == 1 then redis.call("EXPIRE", KEYS[1], 3600) end
    return n
  `, [`leads:${kind}:${hash}`], []);
  if (!Number.isSafeInteger(count) || count < 1) throw new Error("Admission unavailable.");
  return count <= (kind === "ip" ? 5 : 3);
}

export async function claimEmail(reportId: string) {
  return await redis().set("leads:email:" + reportId, "1", { nx: true, ex: 60 }) === "OK";
}
