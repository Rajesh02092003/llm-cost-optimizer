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

// Direct Next development has no trusted proxy. Keep all localhost requests
// in one loopback bucket, regardless of client-supplied forwarding headers.
export function clientAddress(headers: Headers) {
  if (!process.env.VERCEL && process.env.NODE_ENV === "development" &&
      new URL(process.env.APP_BASE_URL ?? "").hostname === "localhost") {
    return "127.0.0.1";
  }
  // The ingress must overwrite this header. Next preserves user-provided XFF.
  const ip = headers.get(process.env.VERCEL ? "x-vercel-forwarded-for" : "x-real-ip")?.trim();
  if (!ip || !isIP(ip)) throw new Error("Trusted client address unavailable.");
  return isIP(ip) === 6 ? new URL("http://[" + ip + "]").hostname : ip;
}

export async function admit(kind: "ip" | "recipient", value: string) {
  const hash = createHash("sha256").update(value).digest("hex");
  const result = await redis().eval(`
    local n = redis.call("INCR", KEYS[1])
    if n == 1 then redis.call("EXPIRE", KEYS[1], 3600) end
    return n
  `, [`leads:${kind}:${hash}`], []);
  const count = typeof result === "string" && /^[1-9]\d*$/.test(result) ? Number(result) : result;
  if (typeof count !== "number" || !Number.isSafeInteger(count) || count < 1) {
    throw new Error("Admission unavailable.");
  }
  return count <= (kind === "ip" ? 5 : 3);
}

export async function claimEmail(reportId: string) {
  return await redis().set("leads:email:" + reportId, "1", { nx: true, ex: 60 }) === "OK";
}
