"use client";

import { useState } from "react";

type Field = {
  value: string;
  inferred: boolean;
};

type DraftWorkload = {
  provider: Field;
  model: Field;
  monthlyRequests: Field;
  inputTokens: Field;
  outputTokens: Field;
  taskType: Field;
  qualityRequirement: Field;
  repeatedPrefixShare: Field;
  batchProcessingShare: Field;
};

type ModelOption = {
  id: string;
  name: string;
  tier: string;
  availability?: string;
};

type Props = {
  modelCatalog: Record<string, ModelOption[]>;
  onApply: (
    workloads: {
      provider: string;
      model: string;
      monthlyRequests: string;
      inputTokens: string;
      outputTokens: string;
      taskType: string;
      qualityRequirement: string;
      repeatedPrefixShare: string;
      batchProcessingShare: string;
    }[],
  ) => void;
};

const FIELD_LABELS: Record<keyof DraftWorkload, string> = {
  provider: "AI Provider",
  model: "AI Model",
  monthlyRequests: "Monthly Requests",
  inputTokens: "Average Input Tokens",
  outputTokens: "Average Output Tokens",
  taskType: "Task Type",
  qualityRequirement: "Quality Requirement",
  repeatedPrefixShare: "Repeated Prefix Share (%)",
  batchProcessingShare: "Batch Processing Share (%)",
};

const OPTIONS: Partial<Record<keyof DraftWorkload, string[]>> = {
  provider: [
    "openai",
    "anthropic",
    "google-gemini",
    "mistral",
    "deepseek",
    "groq",
  ],
  taskType: [
    "chat",
    "classification",
    "summarization",
    "code-generation",
    "rag",
    "agentic",
  ],
  qualityRequirement: [
    "must-stay-frontier",
    "good-enough",
    "cheapest-that-works",
  ],
};

// Explicit inline styles to prevent global CSS from making text invisible.
const readableFieldStyle: React.CSSProperties = {
  color: "#111827",
  WebkitTextFillColor: "#111827",
  backgroundColor: "#ffffff",
  opacity: 1,
  colorScheme: "light",
};

const inputClass =
  "w-full rounded-lg border border-slate-300 p-3 text-sm shadow-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100";

export default function PlainEnglishIntake({ modelCatalog, onApply }: Props) {
  const [description, setDescription] = useState("");
  const [drafts, setDrafts] = useState<DraftWorkload[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const updateField = (
    index: number,
    key: keyof DraftWorkload,
    value: string,
  ) => {
    setDrafts((current) =>
      current.map((workload, i) =>
        i === index
          ? {
              ...workload,
              [key]: { value, inferred: false },
              ...(key === "provider"
                ? { model: { value: "", inferred: false } }
                : {}),
            }
          : workload,
      ),
    );
  };

  const extractWorkloads = async () => {
    setError("");
    setDrafts([]);

    if (!description.trim()) {
      setError("Please describe your AI workload first.");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch("/api/intake", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ description }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Unable to extract workload.");
      }

      setDrafts(data.workloads);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  };

  const applyWorkloads = () => {
    const values = drafts.map((workload) => ({
      provider: workload.provider.value,
      model: workload.model.value,
      monthlyRequests: workload.monthlyRequests.value,
      inputTokens: workload.inputTokens.value,
      outputTokens: workload.outputTokens.value,
      taskType: workload.taskType.value,
      qualityRequirement: workload.qualityRequirement.value,
      repeatedPrefixShare: workload.repeatedPrefixShare.value,
      batchProcessingShare: workload.batchProcessingShare.value,
    }));

    onApply(values);
    setDrafts([]);
    setDescription("");
    setError("");
  };

  return (
    <section className="mt-8 rounded-xl border border-blue-200 bg-blue-50 p-6 text-slate-900 shadow-sm">
      <h2 className="text-xl font-semibold text-slate-900">
        Describe Your Workload with AI
      </h2>

      <p className="mt-2 text-sm leading-6 text-slate-700">
        Describe how your application uses AI in plain English. AI will extract
        workload details for your review.
      </p>

      <textarea
        value={description}
        onChange={(e) => setDescription(e.target.value)}
        maxLength={4000}
        rows={5}
        placeholder="Example: We use GPT-OSS through Groq for customer support. We process around 10,000 requests per month. Each request has about 1,500 input tokens and 500 output tokens. Around 30% of requests can wait for batch processing..."
        className={`mt-4 ${inputClass}`}
        style={readableFieldStyle}
      />

      <p className="mt-1 text-right text-xs text-slate-600">
        {description.length}/4000 characters
      </p>

      <button
        type="button"
        onClick={extractWorkloads}
        disabled={loading}
        className="mt-3 rounded-lg bg-blue-700 px-5 py-3 font-medium text-white transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {loading ? "Extracting..." : "Extract with AI"}
      </button>

      {error && (
        <p className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">
          {error}
        </p>
      )}

      {drafts.length > 0 && (
        <div className="mt-6 rounded-xl border border-blue-200 bg-white p-5 shadow-sm">
          <h3 className="text-lg font-semibold text-slate-900">
            Review Extracted Workloads
          </h3>

          <p className="mt-1 text-sm leading-6 text-slate-600">
            Check and edit every value. Inferred values are marked. Unknown
            values can remain blank.
          </p>

          {drafts.map((workload, index) => (
            <div
              key={index}
              className="mt-5 rounded-xl border border-slate-300 bg-slate-50 p-5"
            >
              <h4 className="mb-5 border-b border-slate-200 pb-3 font-semibold text-slate-900">
                Workload {index + 1}
              </h4>

              {(Object.keys(FIELD_LABELS) as (keyof DraftWorkload)[]).map(
                (key) => {
                  const field = workload[key];
                  const options = OPTIONS[key];

                  let modelOptions: ModelOption[] = [];

                  if (key === "model") {
                    modelOptions = modelCatalog[workload.provider.value] || [];
                  }

                  return (
                    <div key={key} className="mb-5 last:mb-0">
                      <label className="mb-2 flex flex-wrap items-center gap-2 text-sm font-semibold text-slate-800">
                        {FIELD_LABELS[key]}

                        {field.inferred && (
                          <span className="rounded-full border border-amber-300 bg-amber-100 px-2.5 py-1 text-xs font-medium text-amber-900">
                            Inferred
                          </span>
                        )}
                      </label>

                      {options ? (
                        <select
                          value={field.value}
                          onChange={(e) =>
                            updateField(index, key, e.target.value)
                          }
                          className={inputClass}
                          style={readableFieldStyle}
                        >
                          <option value="">Unknown / Select</option>
                          {options.map((option) => (
                            <option
                              key={option}
                              value={option}
                              style={readableFieldStyle}
                            >
                              {option}
                            </option>
                          ))}
                        </select>
                      ) : key === "model" ? (
                        <select
                          value={field.value}
                          onChange={(e) =>
                            updateField(index, key, e.target.value)
                          }
                          className={inputClass}
                          style={readableFieldStyle}
                        >
                          <option value="" style={readableFieldStyle}>
                            Unknown / Select
                          </option>
                          {modelOptions.map((option) => (
                            <option
                              key={option.id}
                              value={option.id}
                              style={readableFieldStyle}
                            >
                              {option.name} ({option.tier})
                            </option>
                          ))}
                        </select>
                      ) : (
                        <input
                          type="text"
                          value={field.value}
                          onChange={(e) =>
                            updateField(index, key, e.target.value)
                          }
                          className={inputClass}
                          style={readableFieldStyle}
                        />
                      )}
                    </div>
                  );
                },
              )}
            </div>
          ))}

          <button
            type="button"
            onClick={applyWorkloads}
            className="mt-5 rounded-lg bg-green-700 px-5 py-3 font-semibold text-white transition hover:bg-green-800"
          >
            Approve and Add to Workload Form
          </button>
        </div>
      )}

      <p className="mt-4 text-xs leading-5 text-slate-600">
        You can always skip AI extraction and enter workload details manually
        using the form below.
      </p>
    </section>
  );
}
