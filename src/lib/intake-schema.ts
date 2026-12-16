
import { z } from "zod";

const fieldSchema = z.object({
  value: z.string(),
  inferred: z.boolean(),
}).strict();

export const intakeResponseSchema = z.object({
  workloads: z.array(
    z.object({
      provider: fieldSchema,
      model: fieldSchema,
      monthlyRequests: fieldSchema,
      inputTokens: fieldSchema,
      outputTokens: fieldSchema,
      taskType: fieldSchema,
      qualityRequirement: fieldSchema,
      repeatedPrefixShare: fieldSchema,
      batchProcessingShare: fieldSchema,
    }).strict(),
  ).min(1).max(10),
}).strict();

export type IntakeResponse = z.infer<typeof intakeResponseSchema>;
