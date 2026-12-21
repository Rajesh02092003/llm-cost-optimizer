import { z } from "zod";
import { invalidNumber } from "./workload-numbers";

export const spendBands = ["Under $100", "$100–$499", "$500–$999", "$1,000–$4,999", "$5,000–$9,999", "$10,000+"] as const;

const field = z.string().trim().min(1).max(100);
const optionalText = (max: number) => z.string().trim().max(max)
  .regex(/^[^\x00-\x1f\x7f]*$/).nullish().transform(value => value || null);

// Check raw strings before trimming can hide an invalid number control value.
const numeric = z.string().max(100);
const workload = z.strictObject({
  provider: field,
  model: field,
  monthlyRequests: numeric,
  inputTokens: numeric,
  outputTokens: numeric,
  taskType: z.enum(["chat", "classification", "summarization", "code-generation", "rag", "agentic"]),
  qualityRequirement: z.enum(["must-stay-frontier", "good-enough", "cheapest-that-works"]),
  repeatedPrefixShare: numeric,
  batchProcessingShare: numeric,
  easyRequestShare: numeric.optional(),
  cacheHitShare: numeric.optional(),
  cacheHours: numeric.optional(),
}).refine(row => !invalidNumber(row));

export const leadSchema = z.strictObject({
  submissionId: z.uuidv4(),
  email: z.string().trim().max(254).email().toLowerCase(),
  companyName: optionalText(120),
  role: optionalText(100),
  monthlySpendBand: z.enum(spendBands).nullish(),
  workloads: z.array(workload).min(1).max(50),
});

export type LeadSubmission = z.output<typeof leadSchema>;
