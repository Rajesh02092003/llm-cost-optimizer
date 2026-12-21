import "server-only";
import { Redis } from "@upstash/redis";
import { createHash } from "node:crypto";
import { z } from "zod";
import { getProvider, MODEL_PRICING, promptRates } from "./cost_engine";
import { databaseRequest } from "./database";
import { sendPriceAlert } from "./email";
import { managementToken } from "./alert-token";
import { leadSchema } from "./lead-schema";
import { reportOrigin } from "./lead-store";
import { calculateReport } from "./report";

// Bump with the reviewed official links and check dates in PRICING_SOURCES.md.
const edition = "2026-12-21.1";
const digest = (value: string) => createHash("sha256").update(value).digest("hex");
const queue = "alerts:v1:due";
const key = (id: string) => "alerts:v1:report:" + id;
type Workloads = z.output<typeof leadSchema>["workloads"];
type Snapshot = {
  revision: string;
  rates: Record<string, number | null>;
  current: string; optimized: string; savings: string;
};
type Subscription = {
  binding: string; consentAt: number; models: string[]; baseline: Snapshot;
  pending?: { event: string; started: number; next: Snapshot; message: string };
};

function store() {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) throw new Error("Missing storage");
  return new Redis({ url, token, retry: false, automaticDeserialization: false,
    signal: AbortSignal.timeout(45000) });
}

async function owner(id: string) {
  const rows = await databaseRequest("reports", { query: new URLSearchParams({
    select: "workloads,leads!inner(email)", id: "eq." + id, limit: "1",
  }) });
  const [row] = z.tuple([z.object({
    workloads: leadSchema.shape.workloads, leads: z.object({ email: z.email() }),
  })]).parse(rows);
  const email = row.leads.email;
  return { email, token: managementToken(id, email), workloads: row.workloads };
}

export function snapshot(workloads: Workloads): Snapshot {
  const rates: Snapshot["rates"] = {};
  for (const row of workloads) {
    for (const model of MODEL_PRICING.filter(m => getProvider(m.id) === row.provider)) {
      const effective = promptRates(model, Number(row.inputTokens));
      for (const field of ["input","output","cachedInput","shortWrite","cacheWrite12h","batchInput","batchOutput"] as const) {
        rates[model.id + " (" + row.inputTokens + " input tokens) " + field] = effective[field] ?? null;
      }
    }
  }
  const { summary } = calculateReport(workloads);
  return { revision: edition + "-" + digest(JSON.stringify(rates)).slice(0, 16), rates,
    current: summary.currentTotal.toFixed(2), optimized: summary.optimizedTotal.toFixed(2),
    savings: summary.monthlySavings.toFixed(2) };
}

export function impact(before: Snapshot, after: Snapshot) {
  if (before.savings === after.savings) return null;
  const changes = [...new Set([...Object.keys(before.rates), ...Object.keys(after.rates)])]
    .filter(k => before.rates[k] !== after.rates[k]);
  if (!changes.length) return null;
  const rate = (n: number | null | undefined) => n == null ? "unavailable" : "$" + n;
  return [
    "Your saved workloads were recalculated against TokenTuner’s reviewed catalog.",
    "Pricing revision " + before.revision + " → " + after.revision,
    "Changed rates in your provider comparison (USD per million tokens):",
    ...changes.slice(0, 8).map(k => k + ": " + rate(before.rates[k]) + " → " + rate(after.rates[k])),
    changes.length > 8 ? "Additional changed rates: " + (changes.length - 8) : "",
    "Monthly current cost: $" + before.current + " → $" + after.current,
    "Monthly optimized cost: $" + before.optimized + " → $" + after.optimized,
    "Monthly savings: $" + before.savings + " → $" + after.savings,
    "These are estimates. The original report remains unchanged.",
  ].join("\n");
}

// Never resurrect withdrawn consent, even if an old email is replayed.
export async function changeConsent(id: string, token: string, subscribe: boolean) {
  const redis = store();
  if (!subscribe) {
    await redis.eval("redis.call('SET',KEYS[1],'revoked'); return redis.call('ZREM',KEYS[2],ARGV[1])",
      [key(id), queue], [id]);
    return true;
  }
  const existing = await redis.get<string>(key(id));
  if (existing) return existing !== "revoked" && JSON.parse(existing).binding === digest(token);
  const user = await owner(id);
  if (user.token !== token) return false;
  const state: Subscription = { binding: digest(token), consentAt: Date.now(),
    models: [...new Set(user.workloads.map(w => w.model))], baseline: snapshot(user.workloads) };
  const result = await redis.eval(`
    local current = redis.call('GET',KEYS[1])
    if current == 'revoked' then return 0 end
    if not current then redis.call('SET',KEYS[1],ARGV[1]) end
    redis.call('ZADD',KEYS[2],'NX',ARGV[2],ARGV[3])
    return 1`, [key(id), queue], [JSON.stringify(state), Date.now(), id]);
  return result === 1;
}

// Compare-and-swap prevents concurrent workers and revocation races from restoring old state.
async function swap(redis: Redis, id: string, old: string, updated: Subscription) {
  const next = JSON.stringify(updated);
  const ok = await redis.eval(`
    if redis.call('GET',KEYS[1]) ~= ARGV[1] then return 0 end
    redis.call('SET',KEYS[1],ARGV[2])
    return 1`, [key(id)], [old, next]);
  return ok === 1 ? next : null;
}

async function processOne(redis: Redis, id: string) {
  const raw = await redis.get<string>(key(id));
  if (!raw || raw === "revoked") return;
  const state: Subscription = JSON.parse(raw);
  const user = await owner(id);
  if (digest(user.token) !== state.binding) throw new Error("Ownership changed");
  let expected = raw;
  if (!state.pending) {
    const next = snapshot(user.workloads);
    if (next.revision === state.baseline.revision) return;
    const message = impact(state.baseline, next);
    if (!message) {
      await swap(redis, id, raw, { ...state, baseline: next });
      return;
    }
    const started = Date.now();
    state.pending = { started, next, message, event: digest(id + ":" + next.revision + ":" + started) };
    const claimed = await swap(redis, id, raw, state);
    if (!claimed) return;
    expected = claimed;
  }
  const job = state.pending;
  // After the provider deduplication window an unknown receipt needs human reconciliation.
  if (Date.now() - job.started >= 23 * 3600000) throw new Error("Review receipt");
  if (await redis.get(key(id)) !== expected) return;
  await sendPriceAlert(user.email, job.event, job.message +
    "\n\nUnsubscribe or manage privately: " + reportOrigin() + "/alerts#" + user.token);
  await swap(redis, id, expected, { ...state, baseline: job.next, pending: undefined });
}

export async function runAlerts() {
  const redis = store();
  const start = Date.now();
  let processed = 0, failed = 0;
  while (processed < 10 && Date.now() - start < 20000) {
    // Rotate claimed work behind other due reports. A crashed worker leaves a finite lease.
    const id = await redis.eval(`
      local ids = redis.call('ZRANGEBYSCORE',KEYS[1],'-inf',ARGV[1],'LIMIT',0,1)
      if #ids == 0 then return nil end
      redis.call('ZADD',KEYS[1],ARGV[2],ids[1])
      return ids[1]`, [queue], [Date.now(), Date.now() + 3600000]);
    if (id === null) break;
    processed++;
    try { await processOne(redis, z.uuid().parse(id)); }
    catch { failed++; }
  }
  return { processed, failed };
}
