import { getProvider, MODEL_PRICING } from "./cost_engine";

export function validateFile(file: Pick<File, "name" | "size" | "type">) {
  if (!/\.csv$/i.test(file.name) || !["", "text/plain", "text/csv", "application/csv", "application/vnd.ms-excel"].includes(file.type)) {
    throw new Error("Choose a CSV file.");
  }
  if (!file.size || file.size > 1048576) throw new Error("Choose a nonempty CSV up to 1 MiB.");
}

// Quoted commas, doubled quotes, CRLF and embedded newlines. Never evaluate cells.
function rows(text: string) {
  const table: string[][] = [];
  let row: string[] = [], value = "", quoted = false, closed = false;
  for (let i = 0; i <= text.length; i++) {
    const c = text[i] ?? "\n";
    if (quoted) {
      if (c !== '"') value += c;
      else if (text[i+1] === '"') { value += '"'; i++; }
      else { quoted = false; closed = true; }
    } else if (c === "," || c === "\r" || c === "\n") {
      row.push(value.trim());
      if (row.length > 100) throw new Error("Maximum 100 columns.");
      value = ""; closed = false;
      if (c !== ",") {
        if (row.length > 1 || row[0]) table.push(row);
        if (table.length > 10001) throw new Error("Maximum 10,000 data rows.");
        row = [];
      }
    } else if (closed || (c === '"' && value)) throw new Error("Malformed quoted field.");
    else if (c === '"') quoted = true;
    else value += c;
  }
  if (quoted) throw new Error("Unclosed CSV quote.");
  return table;
}

export type UsageMapping = {
  provider: "openai" | "anthropic";
  model: string;
  input: string;
  output: string;
  requests: string;
};

export function usageTable(text: string) {
  if (text.includes("\0") || text.includes("\uFFFD")) throw new Error("Use UTF-8 CSV.");
  const [header, ...data] = rows(text.replace(/^\uFEFF/, ""));
  if (!data.length) throw new Error("Include a header and usage rows.");
  const fields = header.map(h => h.toLowerCase());
  if (new Set(fields).size !== fields.length || fields.includes("")) {
    throw new Error("CSV headings must be unique and nonempty.");
  }
  return { header, data };
}

export function parseUsage(text: string) {
  return mapUsage(usageTable(text));
}

export function mapUsage({ header, data }: ReturnType<typeof usageTable>, mapping?: UsageMapping) {
  const aliases: Record<string, string> = {
    model_id: "model", total_input_tokens: "input_tokens", prompt_tokens: "input_tokens",
    completion_tokens: "output_tokens", requests: "num_model_requests", request_count: "num_model_requests",
    num_requests: "num_model_requests", n_requests: "num_model_requests",
    cache_creation_ephemeral_5m_input_tokens: "cache_creation.ephemeral_5m_input_tokens",
    cache_creation_ephemeral_1h_input_tokens: "cache_creation.ephemeral_1h_input_tokens",
  };
  const normalize = (s: string) => s.toLowerCase().replace(/[ -]+/g, "_");
  const fields = header.map(h => {
    if (mapping) return h.toLowerCase();
    const key = normalize(h);
    return Object.hasOwn(aliases, key) ? aliases[key] : key;
  });
  if (new Set(fields).size !== fields.length) throw new Error("Ambiguous columns. Map totals manually.");
  const modelField = mapping?.model.toLowerCase() ?? "model";
  const outputField = mapping?.output.toLowerCase() ?? "output_tokens";
  const anthropic = mapping ? mapping.provider === "anthropic" :
    fields.includes("uncached_input_tokens") || (header.some(h => normalize(h) === "total_input_tokens") &&
      data[0][fields.indexOf(modelField)]?.startsWith("claude-"));
  const split = ["cache_creation.ephemeral_5m_input_tokens", "cache_creation.ephemeral_1h_input_tokens"];
  const aggregate = "cache_creation_input_tokens";
  const cache = ["cache_read_input_tokens", aggregate, ...split];
  const partial = fields.includes("uncached_input_tokens");
  if (!mapping && anthropic && ((!partial && cache.some(k => fields.includes(k))) ||
      (fields.includes(aggregate) && split.some(k => fields.includes(k))))) {
    throw new Error("Ambiguous cache totals. Map total input manually.");
  }
  const inputs = mapping ? [mapping.input.toLowerCase()] : partial ?
    ["uncached_input_tokens", cache[0], ...(fields.includes(aggregate) ? [aggregate] : split)] : ["input_tokens"];
  const requests = mapping ? mapping.requests.toLowerCase() : fields.includes("num_model_requests") ? "num_model_requests" : "";
  const required = [modelField, outputField, ...inputs, ...(requests ? [requests] : [])];
  if (new Set(required).size !== required.length || required.some(k => !fields.includes(k)) ||
      (!mapping && partial && fields.includes("input_tokens"))) {
    throw new Error("Missing, ambiguous or duplicate columns. Check the supported formats.");
  }
  if (mapping && ["uncached_input_tokens", "input_cached_tokens", ...cache, "cached_tokens"].includes(normalize(inputs[0]).replace("cache_creation_ephemeral", "cache_creation.ephemeral"))) {
    throw new Error("Choose total input tokens, not a partial cache or uncached count.");
  }
  const provider = anthropic ? "anthropic" : "openai";
  const groups = new Map<string, { requests: number; input: number; output: number }>();
  for (const [index, row] of data.entries()) {
    const fail = (message: string): never => { throw new Error("Record " + (index + 1) + ": " + message); };
    if (row.length !== fields.length) fail("wrong number of columns.");
    const cell = (name: string) => row[fields.indexOf(name)];
    const number = (name: string) => {
      const raw = cell(name);
      if (!/^\d+$/.test(raw) || !Number.isSafeInteger(Number(raw))) fail("invalid " + name + ".");
      return Number(raw);
    };
    if (fields.includes("provider") && cell("provider").toLowerCase() !== provider) fail("provider mismatch.");
    const model = cell(modelField);
    if (!MODEL_PRICING.some(m => m.id === model) || getProvider(model) !== provider) fail("model is outside the supported provider catalog.");
    const sum = groups.get(model) ?? { requests: 0, input: 0, output: 0 };
    const count = requests ? number(requests) : 0;
    const tokens = inputs.reduce((n, k) => n + number(k), 0);
    const output = number(outputField);
    if (requests && !count && (tokens || output)) fail("tokens without requests.");
    sum.requests += count;
    sum.input += tokens;
    sum.output += output;
    if (![sum.requests, sum.input + sum.output].every(Number.isSafeInteger)) fail("usage exceeds safe precision.");
    groups.set(model, sum);
  }
  const items = Array.from(groups, ([model, totals]) => ({ provider, model, ...totals }));
  if (requests && items.some(i => !i.requests)) throw new Error("A model has no requests.");
  return { records: data.length, items };
}

export function average(item: ReturnType<typeof parseUsage>["items"][number], requests: string) {
  const count = Number(requests);
  if (!/^\d+$/.test(requests) || !Number.isSafeInteger(count) || count < 1) return null;
  return {
    provider: item.provider, model: item.model, monthlyRequests: String(count),
    inputTokens: String(Math.round(item.input / count)), outputTokens: String(Math.round(item.output / count)),
    taskType: "", qualityRequirement: "", repeatedPrefixShare: "", batchProcessingShare: "",
  };
}
