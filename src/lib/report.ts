import { MODEL_PRICING, calculateWorkloadCost, flashPromotionActive, getProvider, totals, type WorkloadInput } from "./cost_engine";

// Keep this snapshot deterministic for RPC retries. Supabase records created_at.
export function calculateReport(workloads: WorkloadInput[]) {
  const results = workloads.map((input, index) => {
    const current = MODEL_PRICING.find(m => m.id === input.model);
    if (!current || getProvider(current.id) !== input.provider) {
      throw new Error("Invalid provider or model.");
    }
    const calc = calculateWorkloadCost(input, current);
    return { workload: { ...input, id: index + 1 }, current, calc };
  });
  const summary = totals(results.map(row => row.calc));
  return { version: 1 as const, results, summary, promotion: flashPromotionActive() };
}

export type Report = ReturnType<typeof calculateReport>;
