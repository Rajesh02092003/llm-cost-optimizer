
import { describe, expect, it } from "vitest";
import { intakeResponseSchema } from "./intake-schema";

describe("intakeResponseSchema", () => {
  it("accepts a valid LLM response", () => {
    const validResponse = {
      workloads: [
        {
          provider: { value: "OpenAI", inferred: false },
          model: { value: "GPT-4o", inferred: false },
          monthlyRequests: { value: "20000", inferred: false },
          inputTokens: { value: "1000", inferred: false },
          outputTokens: { value: "500", inferred: false },
          taskType: { value: "Chat", inferred: false },
          qualityRequirement: { value: "High", inferred: false },
          repeatedPrefixShare: { value: "20", inferred: false },
          batchProcessingShare: { value: "30", inferred: false },
        },
      ],
    };

    const result = intakeResponseSchema.safeParse(validResponse);

    expect(result.success).toBe(true);
  });

  it("rejects an invalid LLM response", () => {
    const invalidResponse = {
      workloads: [
        {
          provider: { value: "OpenAI", inferred: "false" },
          model: { value: "GPT-4o", inferred: false },
          monthlyRequests: { value: "20000", inferred: false },
          inputTokens: { value: "1000", inferred: false },
          outputTokens: { value: "500", inferred: false },
          taskType: { value: "Chat", inferred: false },
          qualityRequirement: { value: "High", inferred: false },
          repeatedPrefixShare: { value: "20", inferred: false },
          batchProcessingShare: { value: "30", inferred: false },
        },
      ],
    };

    const result = intakeResponseSchema.safeParse(invalidResponse);

    expect(result.success).toBe(false);
  });
});
