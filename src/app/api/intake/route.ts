
import { NextRequest, NextResponse } from "next/server";
import { createHash } from "crypto";
import { Redis } from "@upstash/redis";
import { intakeResponseSchema } from "@/lib/intake-schema";
import { INTAKE_SYSTEM_PROMPT } from "@/lib/intake-prompt";

const MAX_INPUT_LENGTH = 4000;
const MODEL = "openai/gpt-oss-20b";

// Reserve the full published input window plus the completion cap, rounded
// upward to 1/10,000 USD units. No refunds for partial or failed calls.
const MAX_COMPLETION = 1200;
const RESERVATION = Math.ceil((131072 * 0.17 + MAX_COMPLETION * 0.36) / 100);

const LIMIT_SCRIPT = `
local ipCount = redis.call("INCR", KEYS[1])

if ipCount == 1 then
  redis.call("EXPIRE", KEYS[1], tonumber(ARGV[1]))
end

if ipCount > tonumber(ARGV[2]) then
  return -1
end

-- Within EVAL no other admission can run between the check and debit.
local used = tonumber(redis.call("GET", KEYS[2]) or "0")
local amount = tonumber(ARGV[3])
if not used or used < 0 or used ~= math.floor(used) then return -3 end
if used + amount > tonumber(ARGV[5]) then return -2 end
local total = redis.call("INCRBY", KEYS[2], amount)
if total == amount then redis.call("EXPIRE", KEYS[2], tonumber(ARGV[4])) end
return 1
`;

export async function POST(request: NextRequest) {
  try {
    const apiKey = process.env.GROQ_API_KEY;

    if (!apiKey) {
      return NextResponse.json(
        { error: "Groq API key is not configured." },
        { status: 503 },
      );
    }

    let body: unknown;

    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { error: "Invalid JSON request body." },
        { status: 400 },
      );
    }

    const description =
      typeof body === "object" &&
      body !== null &&
      "description" in body
        ? body.description
        : undefined;

    if (
      typeof description !== "string" ||
      description.trim().length === 0
    ) {
      return NextResponse.json(
        { error: "Please enter a workload description." },
        { status: 400 },
      );
    }

    if (description.length > MAX_INPUT_LENGTH) {
      return NextResponse.json(
        { error: "Description cannot exceed 4000 characters." },
        { status: 400 },
      );
    }

    // Do not retry an ambiguous debit. Provider attempts retain the reservation.
    try {
      const redisUrl = process.env.UPSTASH_REDIS_REST_URL;
      const redisToken = process.env.UPSTASH_REDIS_REST_TOKEN;

      if (!redisUrl || !redisToken) {
        return NextResponse.json(
          { error: "Persistent rate-limit storage is not configured yet." },
          { status: 503 },
        );
      }

      const forwardedFor = request.headers.get("x-forwarded-for");
      const ip = forwardedFor?.split(",")[0]?.trim() || "unknown";

      const ipHash = createHash("sha256")
        .update(ip)
        .digest("hex");

      const redis = new Redis({
        url: redisUrl,
        token: redisToken,
        retry: false,
        signal: AbortSignal.timeout(5000),
      });

      const today = new Date().toISOString().slice(0, 10);

      const limitResult = await redis.eval(
        LIMIT_SCRIPT,
        [
          `intake:rate:${ipHash}`,
          `intake:budget:${today}`,
        ],
        [
          3600,
          10,
          RESERVATION,
          172800,
          50000,
        ],
      );

      if (typeof limitResult !== "number" || ![1, -1, -2].includes(limitResult)) {
        return NextResponse.json({ error: "AI budget check unavailable." }, { status: 503 });
      }

      if (limitResult === -1) {
        return NextResponse.json(
          { error: "Rate limit reached. Try again later." },
          { status: 429 },
        );
      }

      if (limitResult === -2) {
        return NextResponse.json(
          { error: "Daily AI usage budget has been reached." },
          { status: 429 },
        );
      }
      if (today !== new Date().toISOString().slice(0, 10)) {
        return NextResponse.json({ error: "Daily budget reset. Please retry." }, { status: 503 });
      }
    } catch {
      return NextResponse.json({ error: "AI budget check unavailable." }, { status: 503 });
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 20000);

    let content: unknown;

    try {
      const groqResponse = await fetch(
        "https://api.groq.com/openai/v1/chat/completions",
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${apiKey}`,
            "Content-Type": "application/json",
          },
          signal: controller.signal,
          redirect: "error",
          body: JSON.stringify({
            model: MODEL,
            messages: [
              {
                role: "system",
                content: INTAKE_SYSTEM_PROMPT,
              },
              {
                role: "user",
                content: description,
              },
            ],
            response_format: {
              type: "json_schema",
              json_schema: {
                name: "workload_intake",
                strict: true,
                schema: {
                  type: "object",
                  properties: {
                    workloads: {
                      type: "array",
                      minItems: 1,
                      maxItems: 10,
                      items: {
                        type: "object",
                        properties: {
                          provider: { $ref: "#/$defs/field" },
                          model: { $ref: "#/$defs/field" },
                          monthlyRequests: { $ref: "#/$defs/field" },
                          inputTokens: { $ref: "#/$defs/field" },
                          outputTokens: { $ref: "#/$defs/field" },
                          taskType: { $ref: "#/$defs/field" },
                          qualityRequirement: { $ref: "#/$defs/field" },
                          repeatedPrefixShare: { $ref: "#/$defs/field" },
                          batchProcessingShare: { $ref: "#/$defs/field" },
                        },
                        required: [
                          "provider",
                          "model",
                          "monthlyRequests",
                          "inputTokens",
                          "outputTokens",
                          "taskType",
                          "qualityRequirement",
                          "repeatedPrefixShare",
                          "batchProcessingShare",
                        ],
                        additionalProperties: false,
                      },
                    },
                  },
                  required: ["workloads"],
                  additionalProperties: false,
                  $defs: {
                    field: {
                      type: "object",
                      properties: {
                        value: { type: "string" },
                        inferred: { type: "boolean" },
                      },
                      required: ["value", "inferred"],
                      additionalProperties: false,
                    },
                  },
                },
              },
            },
            max_completion_tokens: MAX_COMPLETION,
          }),
        },
      );
      if (!groqResponse.ok) {
        return NextResponse.json({ error: "AI service request failed. Please try again." }, { status: 502 });
      }
      const resultBody = await groqResponse.json();
      content = resultBody?.choices?.[0]?.message?.content;
    } catch {
      return controller.signal.aborted
        ? NextResponse.json({ error: "AI request timed out. Please try again." }, { status: 504 })
        : NextResponse.json({ error: "AI service unavailable or returned invalid data." }, { status: 502 });
    } finally {
      clearTimeout(timeout);
    }

    if (typeof content !== "string") {
      return NextResponse.json(
        { error: "AI returned an empty response." },
        { status: 502 },
      );
    }

    let parsed: unknown;

    try {
      parsed = JSON.parse(content);
    } catch {
      return NextResponse.json(
        { error: "AI returned invalid JSON. Please try again." },
        { status: 502 },
      );
    }

    const validated = intakeResponseSchema.safeParse(parsed);

    if (!validated.success) {

      return NextResponse.json(
        { error: "AI response did not pass validation." },
        { status: 422 },
      );
    }

    return NextResponse.json(validated.data);
  } catch (error) {

    const isTimeout =
      error instanceof Error && error.name === "AbortError";

    return NextResponse.json(
      {
        error: isTimeout
          ? "AI request timed out. Please try again."
          : "Unable to process the description. Please try again.",
      },
      { status: isTimeout ? 504 : 500 },
    );
  }
}
