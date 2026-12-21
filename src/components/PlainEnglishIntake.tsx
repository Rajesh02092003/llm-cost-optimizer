"use client";

import { canonicalModelId } from "@/lib/cost_engine";
import { labels, modelDescription } from "@/lib/workload-labels";
import { intakeResponseSchema } from "@/lib/intake-schema";
import { invalidNumber } from "@/lib/workload-numbers";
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
              [key]: {
                value,
                inferred: false,
              },

              ...(key === "provider"
                ? {
                    model: {
                      value: "",
                      inferred: false,
                    },
                  }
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
        signal: AbortSignal.timeout(30000),
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          description,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Unable to extract workload.");
      }

      const parsed = intakeResponseSchema.safeParse(data);
      if (!parsed.success) throw new Error("AI returned invalid workload data.");
      setDrafts(parsed.data.workloads.map(row => {
        const draft = { ...row };
        for (const key of Object.keys(FIELD_LABELS) as (keyof DraftWorkload)[]) {
          const field = row[key];
          const options = OPTIONS[key];
          const value = field.value.trim();
          draft[key] = { ...field, value: options && !options.includes(value) ? "" : value };
        }
        const model = canonicalModelId(draft.model.value);
        const available = modelCatalog[draft.provider.value] ?? [];
        draft.model.value = available.some(m => m.id === model) ? model : "";
        return draft;
      }));
    } catch (err) {
      setError(
        err instanceof Error && err.name === "TimeoutError"
          ? "AI extraction timed out."
          : err instanceof SyntaxError || err instanceof TypeError
          ? "AI extraction is unavailable. Please try again."
          : err instanceof Error
          ? err.message
          : "Something went wrong. You can continue with the manual form.",
      );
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

    for (const [index, row] of values.entries()) {
      const key = invalidNumber(row, true);
      if (key && key in FIELD_LABELS) {
        const label = FIELD_LABELS[key as keyof DraftWorkload];
        setError("Workload " + (index + 1) + ": " + label + " must be " +
          (key.endsWith("Share") ? "a decimal percentage from 0 to 100." :
            key === "monthlyRequests" ? "a positive whole number." : "a non-negative whole number."));
        return;
      }
    }
    onApply(values);

    setDrafts([]);
    setDescription("");
    setError("");
  };

  return (
    <section className="mt-8 rounded-xl border border-blue-200 bg-blue-50 p-3 sm:p-6">
      <h2 className="text-xl font-bold text-slate-900">
        Start with a description
      </h2>

      <p className="mt-2 text-sm text-slate-600">
        Describe how your application uses AI in plain English. Review and edit
        every extracted value before adding it.
      </p>

      <textarea
        aria-label="Describe your workload"
        aria-describedby="description-counter"
        aria-busy={loading}
        value={description}
        onChange={(e) => setDescription(e.target.value)}
        maxLength={4000}
        rows={3}
        placeholder="Example: Our support bot uses GPT-OSS 20B on Groq for 10,000 chats a month. Each chat averages 1,500 input and 500 output tokens. A quarter of requests can wait overnight."
        className="mt-4 w-full rounded-lg border border-slate-300 bg-white p-3 text-slate-900"
      />

      <p id="description-counter" className="mt-1 text-right text-sm text-slate-700">
        {description.length}/4000 characters
      </p>

      <button
        type="button"
        onClick={extractWorkloads}
        disabled={loading}
        className="mt-3 rounded-lg bg-blue-600 px-5 py-3 font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
      >
        {loading ? "Extracting..." : "Extract with AI"}
      </button>

      {error && (
        <p
          role="alert"
          className="mt-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-800"
        >
          {error} Manual entry remains available below.
        </p>
      )}

      {drafts.length > 0 && (
        <div className="mt-6">
          <h3 className="text-lg font-bold text-slate-900">
            Review Extracted Workloads
          </h3>

          <p className="mt-1 text-sm text-slate-600">
            Review inferred values and fill in missing details before calculating.
          </p>

          {drafts.map((workload, index) => (
            <div key={index} className="mt-4 rounded-lg border border-slate-300 bg-white p-3 sm:p-4 grid min-[720px]:grid-cols-2 gap-x-5">
              <h4 className="col-span-full mb-4 font-bold text-slate-900">
                Workload {index + 1}
              </h4>

              {(Object.keys(FIELD_LABELS) as (keyof DraftWorkload)[]).map(
                (key) => {
                  const field = workload[key];
                  const options = OPTIONS[key];

                  const modelOptions =
                    key === "model"
                      ? modelCatalog[workload.provider.value] || []
                      : [];

                  return (
                    <div key={key} className="mb-4 min-w-0">
                      <label htmlFor={"draft-" + index + key} className="mb-2 flex flex-wrap items-center gap-2 text-sm font-semibold text-slate-800">
                        {FIELD_LABELS[key]}

                        {!field.value.trim() ? (
                          <span className="text-sm text-red-800">Missing</span>
                        ) : field.inferred && (
                          <span className="rounded bg-amber-100 px-2 text-sm text-amber-900">
                            Inferred
                          </span>
                        )}
                      </label>

                      {options ? (
                        <select
                          id={"draft-" + index + key}
                          value={field.value}
                          onChange={(e) =>
                            updateField(index, key, e.target.value)
                          }
                          className="w-full rounded-lg border border-slate-300 bg-white p-3 text-base"
                        >
                          <option value="">Unknown / Select</option>

                          {options.map((option) => (
                            <option key={option} value={option}>
                              {labels[option]}
                            </option>
                          ))}
                        </select>
                      ) : key === "model" ? (
                        <>
                          <select disabled={!workload.provider.value}
                            id={"draft-" + index + key}
                            value={field.value}
                            onChange={(e) =>
                              updateField(index, key, e.target.value)
                            }
                            className="w-full rounded-lg border border-slate-300 bg-white p-3 text-base"
                          >
                            <option value="">Unknown / Select</option>

                            {modelOptions.map((option) => (
                              <option key={option.id} value={option.id}>
                                {option.name}
                              </option>
                            ))}
                          </select>
                          <p className="mt-1 text-sm text-slate-700">
                            {modelOptions.filter(m => m.id === field.value).map(modelDescription)}
                          </p>
                        </>
                      ) : (
                        <input
                          type="text"
                          inputMode="decimal"
                          id={"draft-" + index + key}
                          value={field.value}
                          onChange={(e) =>
                            updateField(index, key, e.target.value)
                          }
                          className="w-full rounded-lg border border-slate-300 bg-white p-3 text-base"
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
            className="mt-5 rounded-lg bg-green-700 px-5 py-3 font-semibold text-white hover:bg-green-800"
          >
            Approve and Add to Workload Form
          </button>
        </div>
      )}

      <p className="mt-4 text-sm text-slate-700">
        You can skip AI extraction and enter workload details manually using the
        form below.
      </p>
    </section>
  );
}
