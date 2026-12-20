import { z } from "zod";

const fieldSchema = z.object({
  value: z.string().max(100),
  inferred: z.boolean(),
}).strict();

const workloadSchema = z.object({
  provider: fieldSchema,
  model: fieldSchema,
  monthlyRequests: fieldSchema,
  inputTokens: fieldSchema,
  outputTokens: fieldSchema,
  taskType: fieldSchema,
  qualityRequirement: fieldSchema,
  repeatedPrefixShare: fieldSchema,
  batchProcessingShare: fieldSchema,
}).strict();

export const intakeResponseSchema = z.object({
  workloads: z.array(workloadSchema).min(1).max(10),
}).strict();

export type IntakeResponse = z.infer<
  typeof intakeResponseSchema
>;