// Match the decimal strings a number control can actually display before coercion.
export const whole = (value: string, min: number) =>
  typeof value === "string" && /^\d+$/.test(value) &&
  Number.isSafeInteger(Number(value)) && Number(value) >= min;

export const pct = (value: string) =>
  typeof value === "string" && /^(?:\d+|\d*\.\d+)$/.test(value) && Number(value) <= 100;

const checks = {
  monthlyRequests: (value: string) => whole(value, 1),
  inputTokens: (value: string) => whole(value, 0),
  outputTokens: (value: string) => whole(value, 0),
  repeatedPrefixShare: pct,
  batchProcessingShare: pct,
  easyRequestShare: pct,
  cacheHitShare: pct,
  cacheHours: (value: string) => whole(value, 0),
};

type Key = keyof typeof checks;

// Blank draft fields can still be completed manually. Optional assumptions default to zero.
export function invalidNumber(row: Partial<Record<Key, string>>, draft = false) {
  return (Object.keys(checks) as Key[]).find(key => {
    const value = row[key];
    if (value === "" || value === undefined) {
      return !draft && key !== "easyRequestShare" && key !== "cacheHitShare" && key !== "cacheHours";
    }
    return !checks[key](value);
  });
}
