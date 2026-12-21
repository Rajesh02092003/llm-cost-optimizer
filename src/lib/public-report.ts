import type { Metadata } from "next";
import { z } from "zod";
import { MODEL_PRICING } from "./cost_engine";

// Strip everything except public numeric metrics and catalog identifiers.
const model = z.object({ id: z.string() }).transform(({ id }) =>
  MODEL_PRICING.find(item => item.id === id)?.name ?? "Archived model");
const count = z.string().transform(Number).pipe(z.number().int().nonnegative());
export const publicSnapshot = z.object({
  version: z.literal(1),
  summary: z.object({
    currentTotal: z.number(), optimizedTotal: z.number(),
    monthlySavings: z.number(), annualSavings: z.number(),
  }),
  results: z.array(z.object({
    workload: z.object({ monthlyRequests: count, inputTokens: count, outputTokens: count }),
    current: model,
    calc: z.object({
      model, currentCost: z.number(), optimizedCost: z.number(),
      downgradeSavings: z.number(), batchSavings: z.number(),
      cachingSavings: z.number(), routingSavings: z.number(),
    }),
  })).min(1).max(50),
});

export function dollars(amount: number) {
  if (amount !== 0 && Math.abs(amount) < 0.01) return amount < 0 ? "−<$0.01" : "<$0.01";
  return amount.toLocaleString("en-US", { style: "currency", currency: "USD" });
}

export function savingsLabel(amount: number) {
  return dollars(Math.abs(amount)) + (amount < 0 ? " more per month" : " estimated monthly savings");
}

export function reportMetadata(url: string, amount: number): Metadata {
  const title = savingsLabel(amount) + " | TokenTuner by Meterline";
  const description = "Compare current and optimized LLM costs, request volumes and savings by workload.";
  const image = url + "/og";
  return {
    title, description, alternates: { canonical: url },
    robots: { index: false, follow: false }, referrer: "no-referrer",
    openGraph: { title, description, url, type: "website",
      images: [{ url: image, width: 1200, height: 630, alt: title }] },
    twitter: { card: "summary_large_image", title, description, images: [image] },
  };
}
