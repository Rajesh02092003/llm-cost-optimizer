import { Redis } from "@upstash/redis";
import { createHash } from "node:crypto";
import { z } from "zod";
import { clientAddress } from "../../../lib/lead-rate-limit";
import { LIMIT_SCRIPT } from "../../../lib/ai-admission";
import { leadSchema } from "../../../lib/lead-schema";
import { calculateReport } from "../../../lib/report";

const input = z.strictObject({
  prompt: z.string().trim().min(1).max(600),
  workload: leadSchema.shape.workloads.element,
});
const cap = 512;
const fail = (status: number, error: string) => Response.json({ error }, { status });

async function read(request: Request) {
  const reader = request.body?.getReader();
  if (!reader) return;
  const decoder = new TextDecoder("utf-8", { fatal: true });
  let size = 0, text = "";
  while (true) {
    const { done, value } = await reader.read();
    if (done) return input.parse(JSON.parse(text + decoder.decode()));
    size += value.length;
    if (size > 4096) {
      await reader.cancel();
      return;
    }
    text += decoder.decode(value, { stream: true });
  }
}

export async function POST(request: Request) {
  if (!process.env.APP_BASE_URL || request.headers.get("origin") !== process.env.APP_BASE_URL.replace(/\/$/, "")) {
    return fail(403, "Use the configured TokenTuner site.");
  }
  const body = await read(request).catch(() => null);
  if (!body) return fail(400, "Check the workload and enter 1–600 characters.");
  let row;
  try {
    row = calculateReport([body.workload]).results[0];
  } catch {
    return fail(400, "Invalid workload.");
  }
  const models = [row.current, row.calc.model];
  if (models[0].id === models[1].id || !models.every(m =>
    ["openai/gpt-oss-120b", "openai/gpt-oss-20b"].includes(m.id))) {
    return fail(422, "Only different Groq GPT-OSS models can be compared.");
  }
  const key = process.env.GROQ_API_KEY;
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  const unavailable = () => fail(503, "Comparison unavailable. Your estimate is unchanged.");
  if (!key || !url || !token) return unavailable();
  const answers = [];
  try {
    const ip = createHash("sha256").update(clientAddress(request.headers)).digest("hex");
    const redis = new Redis({ url, token, retry: false, signal: AbortSignal.timeout(25000) });
    for (const model of models) {
      // Reserve the full window plus capped output in USD ten-thousandths.
      const amount = Math.ceil((131072 * model.input + cap * model.output) / 100);
      const day = new Date().toISOString().slice(0, 10);
      const result = await redis.eval(LIMIT_SCRIPT,
        ["spot:rate:" + ip, "intake:budget:" + day], [3600, 4, amount, 172800, 50000]);
      if (result === -1) return fail(429, "Comparison limit reached. Try again in an hour.");
      if (result === -2) return fail(429, "Daily AI budget reached. Try again tomorrow.");
      if (result !== 1 || day !== new Date().toISOString().slice(0, 10)) return unavailable();
      const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
        method: "POST", redirect: "error", cache: "no-store", signal: AbortSignal.timeout(9000),
        headers: { Authorization: "Bearer " + key, "Content-Type": "application/json" },
        body: JSON.stringify({ model: model.id, messages: [{ role: "user", content: body.prompt }],
          max_completion_tokens: cap, reasoning_effort: "low", include_reasoning: false }),
      });
      if (!response.ok) return unavailable();
      const reply = await response.json();
      const choice = reply.choices?.[0];
      const text = choice?.message?.content;
      if (reply.model !== model.id || typeof text !== "string" || !text.trim()) return unavailable();
      answers.push({ model: model.name, text, truncated: choice.finish_reason === "length" });
    }
    return Response.json({ answers }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return unavailable();
  }
}
