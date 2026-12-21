"use client";

import { useState } from "react";
import { average, mapUsage, usageTable, validateFile, type UsageMapping } from "@/lib/usage-csv";

export default function CsvImport({ onApply }: { onApply: (rows: NonNullable<ReturnType<typeof average>>[]) => void }) {
  const [preview, setPreview] = useState<ReturnType<typeof mapUsage>>();
  const [table, setTable] = useState<ReturnType<typeof usageTable>>();
  const [custom, setCustom] = useState(false);
  const [mapping, setMapping] = useState<UsageMapping>({ provider: "openai", model: "", input: "", output: "", requests: "" });
  const [counts, setCounts] = useState<string[]>([]);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const mapped = preview?.items.map((item, i) => average(item, counts[i])) ?? [];

  function review(source: ReturnType<typeof usageTable>, columns?: UsageMapping) {
    try {
      const data = mapUsage(source, columns);
      setCounts(data.items.map(item => item.requests ? String(item.requests) : ""));
      setPreview(data);
      setTable(undefined);
      setMessage("");
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Check the selected columns.");
    }
  }

  async function load(file: File) {
    setBusy(true);
    setMessage("");
    setPreview(undefined);
    setTable(undefined);
    try {
      validateFile(file);
      const source = usageTable(await file.text());
      if (custom) {
        setMapping({ provider: "openai", model: "", input: "", output: "", requests: "" });
        setTable(source);
      } else review(source);
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Could not read this CSV.");
    } finally { setBusy(false); }
  }
  return <details id="import" className="mt-5 rounded-xl border border-teal-200 bg-teal-50 p-4 text-sm text-slate-800">
    <summary className="cursor-pointer font-semibold text-teal-900">Import a usage CSV · OpenAI or Anthropic</summary>
    <p className="my-3">Choose one month of text usage (UTF-8, up to 1 MiB). Rows are combined by model. Only applied workload fields enter browser storage. The file stays on this device.</p>
    <details className="mb-3"><summary className="cursor-pointer underline">Supported columns</summary>
      <p>Both formats need model and output_tokens. Use input_tokens for total input and num_model_requests for volume when available. For Anthropic, flatten the documented usage fields uncached_input_tokens, cache_read_input_tokens, cache_creation.ephemeral_5m_input_tokens and cache_creation.ephemeral_1h_input_tokens. Alternatively use cache_creation_input_tokens instead of both write columns. Enter actual request counts if absent. Console layouts vary. Check totals before applying.</p>
    </details>
    {!preview && !table && <label className="my-3 flex items-center gap-2">
      <input type="checkbox" checked={custom} disabled={busy} onChange={e => setCustom(e.target.checked)}/>
      Choose columns manually for a different export layout
    </label>}
    {!preview && !table && <input aria-label="Monthly usage CSV" type="file" accept=".csv" disabled={busy} className="w-full p-2 file:mr-2 file:font-semibold" onChange={e => {
      const file = e.target.files?.[0]; e.target.value = ""; if (file) void load(file);
    }}/>}
    <p role="status" className="mt-2 font-medium">{busy ? "Reading file…" : message}</p>
    {table && <fieldset className="mt-3 grid min-w-0 gap-3 sm:grid-cols-2">
      <legend className="mb-2 font-semibold">Match totals for one month of text usage</legend>
      <p className="col-span-full">Use total input including cached tokens. Do not select averages, currency or a partial token count.</p>
      <label>Provider
        <select className="block w-full border p-2" value={mapping.provider}
          onChange={e => setMapping({ ...mapping, provider: e.target.value === "anthropic" ? "anthropic" : "openai" })}>
          <option value="openai">OpenAI</option><option value="anthropic">Anthropic</option>
        </select>
      </label>
      {(["model", "input", "output", "requests"] as const).map(key =>
        <label key={key} className="min-w-0">{({ model: "Model ID", input: "Total input tokens", output: "Total output tokens", requests: "Request count" })[key]}
          <select className="block w-full border p-2" value={mapping[key]} onChange={e => setMapping({ ...mapping, [key]: e.target.value })}>
            <option value="">{key === "requests" ? "Enter per model in preview" : "Select a column"}</option>
            {table.header.map(name => <option key={name} value={name}>{name}</option>)}
          </select>
        </label>)}
      <div className="col-span-full flex flex-wrap gap-2">
        <button type="button" className="rounded-lg bg-teal-800 px-4 py-2 font-bold text-white" onClick={() => review(table, mapping)}>Preview mapping</button>
        <button type="button" className="px-4 py-2 underline" onClick={() => { setTable(undefined); setMessage(""); }}>Discard file</button>
      </div>
    </fieldset>}
    {preview && <>
      <p className="mt-3 font-semibold">Usage records: {preview.records} · Workloads: {mapped.length}</p>
      <p>Averages round to whole tokens. Review all fields and complete task, quality and percentages after applying.</p>
      {preview.items.map((item, i) => <div key={item.model} className="my-3 rounded-lg bg-white p-3">
        <strong>{item.provider === "openai" ? "OpenAI" : "Anthropic"} · {item.model}</strong> · {item.input} input / {item.output} output tokens total
        <label className="my-2 block">Monthly requests
          <input className="block w-full rounded border p-1" inputMode="numeric" value={counts[i]} readOnly={!!item.requests}
            onChange={e => setCounts(counts.map((v,j) => i === j ? e.target.value : v))}/>
        </label>
        {mapped[i] ? <p>Per request: {mapped[i].inputTokens} input / {mapped[i].outputTokens} output</p> : "Enter the actual positive whole request count."}
      </div>)}
      <button type="button" className="rounded-lg bg-teal-800 px-4 py-2 font-bold text-white disabled:bg-slate-500"
        disabled={mapped.includes(null)} onClick={() => {
          if (mapped.includes(null)) return;
          onApply(mapped.filter(row => row !== null)); setPreview(undefined);
          setMessage("Added to the editable workloads below.");
        }}>Apply to workloads</button>
      <button type="button" className="px-4 py-2 font-semibold underline" onClick={() => {
        setPreview(undefined); setCounts([]);
      }}>Discard preview</button>
    </>}
  </details>;
}
