"use client";

import { useEffect, useState } from "react";
import PlainEnglishIntake from "@/components/PlainEnglishIntake";
import CsvImport from "@/components/CsvImport";
import CostResults from "@/components/CostResults";

import { MODEL_PRICING, getProvider, canonicalModelId, calculateWorkloadCost, totals } from "@/lib/cost_engine";
import { labels, modelDescription } from "@/lib/workload-labels";
import { whole, pct } from "@/lib/workload-numbers";

type Workload = {
  id: number;
  provider: string;
  model: string;
  monthlyRequests: string;
  inputTokens: string;
  outputTokens: string;
  taskType: string;
  qualityRequirement: string;
  repeatedPrefixShare: string;
  batchProcessingShare: string;
  cacheHitShare?: string;
  cacheHours?: string;
  easyRequestShare?: string;
};

const MODEL_CATALOG: Record<string, typeof MODEL_PRICING> = Object.create(null);
for (const model of MODEL_PRICING) {
  (MODEL_CATALOG[getProvider(model.id)] ??= []).push(model);
}

const empty = (id: number): Workload => ({
  id,
  provider: "",
  model: "",
  monthlyRequests: "",
  inputTokens: "",
  outputTokens: "",
  taskType: "",
  qualityRequirement: "",
  repeatedPrefixShare: "",
  batchProcessingShare: "",
  cacheHitShare: "",
  cacheHours: "",
  easyRequestShare: "",
});

export default function Home() {
  const [workloads, setWorkloads] = useState<Workload[]>([empty(1)]);
  const [storageError, setStorageError] = useState("");
  const [loaded, setLoaded] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);
  const [valid, setValid] = useState(false);

  useEffect(() => {
    // Defer browser storage until hydration. Never replace unreadable saved data.
    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled) return;
      try {
        const saved = localStorage.getItem("llm-workloads");
        if (saved) {
          const rows: unknown = JSON.parse(saved);
          if (!Array.isArray(rows)) throw new Error();
          const restored = rows.map((row, index) => {
            if (!row || typeof row !== "object" || Array.isArray(row)) throw new Error();
            const item = empty(index + 1);
            for (const key of Object.keys(item) as (keyof Workload)[]) {
              if (key === "id" || row[key] === undefined) continue;
              if (["cacheHitShare", "cacheHours", "easyRequestShare"].includes(key) && row.assumptionsVersion !== 1) continue;
              if (typeof row[key] !== "string") throw new Error();
              item[key] = row[key];
            }
            item.model = canonicalModelId(item.model);
            return item;
          });
          if (restored.length) setWorkloads(restored);
          const backup = "llm-workloads-before-nine-fields";
          if (rows.some(row => row.assumptionsVersion !== 1 && ("easyRequestShare" in row || "cacheHitShare" in row || "cacheHours" in row))
              && localStorage.getItem(backup) === null) {
            localStorage.setItem(backup, saved);
          }
        }
        setLoaded(true);
      } catch {
        setStorageError("Saved workloads could not be read. Changes will stay on this page only.");
      }
    });
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    if (loaded) {
      try {
        localStorage.setItem("llm-workloads", JSON.stringify(workloads.map(w => ({ ...w, assumptionsVersion: 1 }))));
      } catch {
        console.error("Unable to save workloads.");
      }
    }
  }, [workloads, loaded]);

  const update = (id: number, key: keyof Workload, value: string) => {
    setWorkloads((ws) =>
      ws.map((w) =>
        w.id === id
          ? {
              ...w,
              [key]: value,
              ...(key === "provider" ? { model: "" } : {}),
              ...(key === "provider" || key === "model" ? { cacheHitShare: "", cacheHours: "", easyRequestShare: "" } : {}),
            }
          : w,
      ),
    );

    setErrors([]);
    setValid(false);
  };

  const add = () => {
    setWorkloads((ws) => [
      ...ws,
      empty(Math.max(0, ...ws.map((w) => w.id)) + 1),
    ]);

    setValid(false);
    setErrors([]);
  };

  const remove = (id: number) => {
    setWorkloads((ws) =>
      ws.length === 1 ? ws : ws.filter((w) => w.id !== id),
    );

    setValid(false);
    setErrors([]);
  };

  const validate = () => {
    const next: string[] = [];

    workloads.forEach((w, i) => {
      const n = i + 1;

      if (!w.provider) {
        next.push(`Workload ${n}: Select an AI Provider.`);
      }

      if (
        !w.model ||
        !MODEL_CATALOG[w.provider]?.some((m) => m.id === w.model)
      ) {
        next.push(`Workload ${n}: Select a valid AI Model.`);
      }

      if (!whole(w.monthlyRequests, 1)) {
        next.push(
          `Workload ${n}: Monthly Requests must be a positive whole number.`,
        );
      }

      if (!whole(w.inputTokens, 0)) {
        next.push(
          `Workload ${n}: Average Input Tokens must be a non-negative whole number.`,
        );
      }

      if (!whole(w.outputTokens, 0)) {
        next.push(
          `Workload ${n}: Average Output Tokens must be a non-negative whole number.`,
        );
      }

      if (
        ![
          "chat",
          "classification",
          "summarization",
          "code-generation",
          "rag",
          "agentic",
        ].includes(w.taskType)
      ) {
        next.push(`Workload ${n}: Select a valid Task Type.`);
      }

      if (
        !["must-stay-frontier", "good-enough", "cheapest-that-works"].includes(
          w.qualityRequirement,
        )
      ) {
        next.push(`Workload ${n}: Select a Quality Requirement.`);
      }

      if (!pct(w.repeatedPrefixShare)) {
        next.push(
          `Workload ${n}: Repeated Prefix Share must be between 0 and 100.`,
        );
      }

      if (!pct(w.batchProcessingShare)) {
        next.push(
          `Workload ${n}: Batch Processing Share must be between 0 and 100.`,
        );
      }
      if (!pct(w.cacheHitShare || "0") || !pct(w.easyRequestShare || "0") || !whole(w.cacheHours || "0", 0)) {
        next.push("Workload " + n + ": Enter percentages from 0 to 100 and non-negative whole cache hours.");
      }

    });

    if (!next.length) {
      try {
        const rows = workloads.map((w, i) => {
          try {
            return calculateWorkloadCost(w, MODEL_PRICING.find(m => m.id === w.model)!);
          } catch (err) {
            throw new Error("Workload " + (i + 1) + ": " + (err instanceof Error ? err.message : "Check inputs."));
          }
        });
        totals(rows);
      } catch (err) {
        next.push(err instanceof Error ? err.message : "Check workload values.");
      }
    }
    setErrors(next);
    setValid(next.length === 0);
  };

  const applyAI = (items: Omit<Workload, "id">[]) => {
    setWorkloads((current) => {
      const emptyIndex = current.findIndex(
        (w) => Object.entries(empty(w.id)).every(([key, value]) => w[key as keyof Workload] === value),
      );

      const base = [...current];
      const remaining = [...items];

      if (emptyIndex >= 0 && remaining.length) {
        base[emptyIndex] = {
          ...remaining.shift()!,
          id: base[emptyIndex].id,
        };
      }

      const nextId = Math.max(0, ...base.map((w) => w.id)) + 1;

      return [
        ...base,
        ...remaining.map((w, i) => ({
          ...w,
          id: nextId + i,
        })),
      ];
    });

    setErrors([]);
    setValid(false);
  };

  const inputClass =
    "w-full min-w-0 rounded-lg border border-slate-300 bg-white p-3 text-base text-slate-900 placeholder:text-slate-500 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200";

  const labelClass = "mb-2 block text-sm font-semibold text-slate-800";

  const field = (
    w: Workload,
    key: keyof Workload,
    label: string,
    placeholder = "",
    type = "text",
  ) => (
    <div className="mt-4 min-w-0" key={key}>
      <label htmlFor={w.id + key} className={labelClass}>{label}</label>

      <input
        id={w.id + key}
        type={type}
        min={type === "number" ? "0" : undefined}
        step={key.endsWith("Share") ? "any" : 1}
        max={key.endsWith("Share") ? 100 : undefined}
        value={w[key] ?? ""}
        onChange={(e) => update(w.id, key, e.target.value)}
        placeholder={placeholder}
        className={inputClass}
      />
    </div>
  );

  return (
    <main className="min-h-screen [overflow-wrap:anywhere]">
      <header className="hero">
        <div className="hero-copy">
          <p className="eyebrow">LLM COST CALCULATOR</p>
          <h1>Optimize your LLM spend.<br/><em>Keep the intelligence.</em></h1>
          <p>Compare models, batch pricing and caching across six providers. Set a quality floor and see your monthly estimate before sharing an email.</p>
          <a href="#manual">Enter manually ↓</a>
          <a href="#import" onClick={() => document.querySelector<HTMLDetailsElement>("#import")?.setAttribute("open", "")}>Import CSV ↓</a>
        </div>
        <svg className="signal" viewBox="0 0 320 200" aria-hidden="true">
          {Array.from({length: 22}, (_, i) => <path key={i} d={`M0 ${90+i*3} C85 ${90+i*3},90 ${-130+i*12},165 ${100+i*3} S250 ${4+i*4},320 ${28+i*4}`} fill="none" stroke={i%4 ? "#4de5cf" : "#c5f989"} opacity={1-i*.032}/>)}
        </svg>
      </header>
      <div className="workspace content-shell">

        <PlainEnglishIntake modelCatalog={MODEL_CATALOG} onApply={applyAI} />

        <section id="manual" className="mt-6 min-w-0 rounded-xl border border-slate-200 bg-white p-3 shadow-sm sm:p-6">
          <h2 className="text-xl font-bold text-slate-900">
            Monthly workloads
          </h2>

          <p className="mt-2 text-sm text-slate-700">
            Enter your current AI model usage. This browser saves your form when local storage is available.
          </p>

          <CsvImport onApply={applyAI} />
          {storageError && <p role="alert" className="mt-2 text-amber-900">{storageError}</p>}

          {workloads.map((w, index) => (
            <div
              key={w.id}
              className="mt-6 min-w-0 rounded-lg border border-slate-300 bg-slate-50 p-3 sm:p-4 grid min-[720px]:grid-cols-2 gap-x-5"
            >
              <div className="col-span-full flex flex-wrap items-center justify-between gap-3">
                <h3 className="text-lg font-bold text-slate-900">
                  Workload {index + 1}
                </h3>

                <button
                  type="button"
                  onClick={() => remove(w.id)}
                  disabled={workloads.length === 1}
                  className="shrink-0 rounded-lg border border-red-300 bg-white px-3 py-2 text-sm font-semibold text-red-700 hover:bg-red-50 disabled:opacity-40"
                >
                  Remove
                </button>
              </div>

              <div className="mt-4 min-w-0">
                <label htmlFor={w.id + "provider"} className={labelClass}>AI Provider</label>

                <select
                  id={w.id + "provider"}
                  value={w.provider}
                  onChange={(e) => update(w.id, "provider", e.target.value)}
                  className={inputClass}
                >
                  <option value="">Select a provider</option>
                  <option value="openai">{labels["openai"]}</option>
                  <option value="anthropic">{labels["anthropic"]}</option>
                  <option value="google-gemini">{labels["google-gemini"]}</option>
                  <option value="mistral">{labels["mistral"]}</option>
                  <option value="deepseek">{labels["deepseek"]}</option>
                  <option value="groq">{labels["groq"]}</option>
                </select>
              </div>

              <div className="mt-4 min-w-0">
                <label htmlFor={w.id + "model"} className={labelClass}>AI Model</label>

                <select
                  id={w.id + "model"}
                  value={w.model}
                  onChange={(e) => update(w.id, "model", e.target.value)}
                  disabled={!w.provider}
                  className={inputClass}
                >
                  <option value="">Select a model</option>

                  {(MODEL_CATALOG[w.provider] || []).map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name}
                    </option>
                  ))}
                </select>
                {w.model && (
                  <p className="mt-1 text-sm text-slate-700">
                    {MODEL_CATALOG[w.provider]?.filter(m => m.id === w.model).map(modelDescription)}
                  </p>
                )}
              </div>

              {field(
                w,
                "monthlyRequests",
                "Monthly Requests",
                "e.g. 10000",
                "number",
              )}

              {field(
                w,
                "inputTokens",
                "Average Input Tokens",
                "e.g. 1500",
                "number",
              )}

              {field(
                w,
                "outputTokens",
                "Average Output Tokens",
                "e.g. 500",
                "number",
              )}

              <div className="mt-4 min-w-0">
                <label htmlFor={w.id + "taskType"} className={labelClass}>Task Type</label>

                <select
                  id={w.id + "taskType"}
                  value={w.taskType}
                  onChange={(e) => update(w.id, "taskType", e.target.value)}
                  className={inputClass}
                >
                  <option value="">Select task type</option>
                  <option value="chat">{labels["chat"]}</option>
                  <option value="classification">{labels["classification"]}</option>
                  <option value="summarization">{labels["summarization"]}</option>
                  <option value="code-generation">{labels["code-generation"]}</option>
                  <option value="rag">{labels["rag"]}</option>
                  <option value="agentic">{labels["agentic"]}</option>
                </select>
              </div>

              <div className="mt-4 min-w-0">
                <label htmlFor={w.id + "qualityRequirement"} className={labelClass}>Quality Requirement</label>

                <select
                  id={w.id + "qualityRequirement"}
                  value={w.qualityRequirement}
                  onChange={(e) =>
                    update(w.id, "qualityRequirement", e.target.value)
                  }
                  className={inputClass}
                >
                  <option value="">Select quality requirement</option>
                  <option value="must-stay-frontier">{labels["must-stay-frontier"]}</option>
                  <option value="good-enough">{labels["good-enough"]}</option>
                  <option value="cheapest-that-works">{labels["cheapest-that-works"]}</option>
                </select>
              </div>

              <div className="min-w-0">
                {field(
                  w,
                  "repeatedPrefixShare",
                  "Repeated Prefix Share (%)",
                  "e.g. 40",
                  "number",
                )}

                <p className="mt-1 text-sm leading-relaxed text-slate-700">
                  Share of input tokens that repeat across requests and may
                  qualify for prompt caching.
                </p>
              </div>

              <div className="min-w-0">
                {field(
                  w,
                  "batchProcessingShare",
                  "Batch Processing Share (%)",
                  "e.g. 30",
                  "number",
                )}

                <p className="mt-1 text-sm leading-relaxed text-slate-700">
                  Share of requests that can wait up to 24 hours for batch
                  processing.
                </p>
              </div>

              <details className="col-span-full mt-5 min-w-0 rounded-lg border border-slate-300 bg-white p-4 text-sm leading-relaxed text-slate-700">
                <summary className="cursor-pointer font-semibold text-blue-800">
                  Monthly caching and routing assumptions (optional)
                  {(w.cacheHitShare || w.easyRequestShare || w.cacheHours) && (
                    <span className="block font-normal text-slate-700">
                      {w.cacheHitShare || "0"}% hits · {w.easyRequestShare || "0"}% easy
                      {w.provider === "google-gemini" && ` · ${w.cacheHours || "0"} storage hours`}
                    </span>
                  )}
                </summary>
                <p className="mt-3">Blank means zero. Use observed traffic or test a scenario. We assume equal average token counts across request groups.</p>
                <div className="grid gap-x-5 sm:grid-cols-2">
                  <div>
                    {field(w, "cacheHitShare", "Cache hits (%)", "0", "number")}
                    <p className="mt-1">Of requests left after batch and routing, how many reuse the repeated prefix above? Allow for expiry. We reserve at least one cold miss and deduct applicable write premiums.</p>
                  </div>
                  <div>
                    {field(w, "easyRequestShare", "Easy requests (% of all requests)", "0", "number")}
                    <p className="mt-1">Use the fraction of routine requests you have validated on a smaller model. Exclude batch traffic. Together they cannot exceed 100%.</p>
                    {pct(w.easyRequestShare || "0") && <p className="mt-1 font-semibold">
                      {Number((100 - Number(w.easyRequestShare || 0)).toFixed(6))}% stay on the original model in the routing comparison, including any batch traffic.
                    </p>}
                  </div>
                  {w.provider === "google-gemini" && <div>
                    {field(w, "cacheHours", "Gemini cache storage (hours/month)", "0", "number")}
                    <p className="mt-1">Enter whole hours for one stored prefix. Zero models implicit caching. Carbon uses implicit caching only.</p>
                  </div>}
                </div>
                <p className="mt-3">Only eligible models and prefixes qualify. Routing requires a tier 1 destination that meets both quality floors. A full switch may save more.</p>
              </details>
            </div>
          ))}

          <div className="mt-6 flex flex-wrap items-center gap-4 border-t border-slate-200 pt-5">
            <button
              type="button"
              onClick={add}
              className="w-full rounded-lg border border-blue-200 bg-blue-50 px-4 py-3 font-semibold text-blue-800 hover:bg-teal-100 sm:w-auto"
            >
              + Add Another Workload
            </button>

            <p className="text-sm font-medium text-slate-700">
              Total Workloads: {workloads.length}
            </p>
            <button
              type="button"
              onClick={validate}
              className="w-full rounded-lg bg-[#0b393b] px-4 py-3 font-semibold text-white hover:bg-blue-800 md:ml-auto md:w-auto"
            >
              Validate and Estimate Cost
            </button>
          </div>

          {errors.length > 0 && (
            <div
              role="alert"
              className="mt-5 rounded-lg border border-red-300 bg-red-50 p-4"
            >
              <h3 className="font-bold text-red-900">
                Please fix the following errors:
              </h3>

              <ul className="mt-2 list-inside list-disc text-sm text-red-800">
                {errors.map((e, i) => (
                  <li key={i}>{e}</li>
                ))}
              </ul>
            </div>
          )}

          {valid && (
            <p className="mt-5 rounded-lg border border-green-300 bg-green-50 p-4 font-semibold text-green-800">
              All workloads are valid. Your estimate is below.
            </p>
          )}
        </section>

        {valid && <CostResults workloads={workloads} />}
      </div>
    </main>
  );
}
