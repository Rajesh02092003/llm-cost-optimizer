
import { NextRequest, NextResponse } from "next/server";
import { createHash } from "crypto";
import { Redis } from "@upstash/redis";
import { intakeResponseSchema } from "@/lib/intake-schema";
import { INTAKE_SYSTEM_PROMPT } from "@/lib/intake-prompt";

const MAX_INPUT_LENGTH = 4000;
const MODEL = "openai/gpt-oss-20b";

const LIMIT_SCRIPT = `
local ipCount = redis.call("INCR", KEYS[1])

if ipCount == 1 then
  redis.call("EXPIRE", KEYS[1], tonumber(ARGV[1]))
end

if ipCount > tonumber(ARGV[2]) then
  return -1
end

local dailySpend = redis.call("INCRBY", KEYS[2], tonumber(ARGV[3]))

if dailySpend == tonumber(ARGV[3]) then
  redis.call("EXPIRE", KEYS[2], tonumber(ARGV[4]))
end

if dailySpend > tonumber(ARGV[5]) then
  redis.call("DECRBY", KEYS[2], tonumber(ARGV[3]))
  return -2
end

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
  typeof body === "object" && body !== null && "description" in body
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

    // Apply rate limits and daily budget only in production.
    if (process.env.NODE_ENV === "production") {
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
      });

      const today = new Date().toISOString().slice(0, 10);

      const limitResult = await redis.eval(
        LIMIT_SCRIPT,
        [
          `intake:rate:${ipHash}`,
          `intake:budget:${today}`,
        ],
        [
          3600,   // Rate-limit window: 1 hour
          10,     // Maximum 10 requests per IP per hour
          15,     // Reserve $0.0015 per request
          172800, // Daily budget key expiry
          50000,  // $5.00 represented in $0.0001 units
        ],
      );

      if (Number(limitResult) === -1) {
        return NextResponse.json(
          { error: "Rate limit reached. Try again later." },
          { status: 429 },
        );
      }

      if (Number(limitResult) === -2) {
        return NextResponse.json(
          { error: "Daily AI usage budget has been reached." },
          { status: 429 },
        );
      }
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 20000);

    let groqResponse: Response;

    try {
      groqResponse = await fetch(
        "https://api.groq.com/openai/v1/chat/completions",
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${apiKey}`,
            "Content-Type": "application/json",
          },
          signal: controller.signal,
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
            max_completion_tokens: 1000,
          }),
        },
      );
    } finally {
      clearTimeout(timeout);
    }

    if (!groqResponse.ok) {
      const errorText = await groqResponse.text();
      console.error("Groq API error:", errorText);

      return NextResponse.json(
        { error: "AI service request failed. Please try again." },
        { status: 502 },
      );
    }

    const resultBody = await groqResponse.json();
    const content = resultBody.choices?.[0]?.message?.content;

    if (typeof content !== "string") {
      return NextResponse.json(
        { error: "AI returned an empty response." },
        { status: 502 },
      );
    }

    const parsed = JSON.parse(content);
    const validated = intakeResponseSchema.safeParse(parsed);

    if (!validated.success) {
      return NextResponse.json(
        { error: "AI response did not pass validation." },
        { status: 422 },
      );
    }

    return NextResponse.json(validated.data);
  } catch (error) {
    console.error("Intake error:", error);

    const message =
      error instanceof Error && error.name === "AbortError"
        ? "AI request timed out. Please try again."
        : "Unable to process the description. Please try again.";

    return NextResponse.json(
  { error: message },
  { status: error instanceof Error && error.name === "AbortError" ? 504 : 500 },
);
  }
}
