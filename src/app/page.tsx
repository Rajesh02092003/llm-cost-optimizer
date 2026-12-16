"use client";

import { useEffect, useState } from "react";
import PlainEnglishIntake from "@/components/PlainEnglishIntake";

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
};

type ModelOption = {
  id: string;
  name: string;
  tier: string;
  availability?: string;
};

const MODEL_CATALOG: Record<string, ModelOption[]> = {
  openai: [
    {
      id: "gpt-6.3-astra",
      name: "GPT-6.3 Astra",
      tier: "Flagship",
    },
    {
      id: "gpt-6.2-sol",
      name: "GPT-6.2 Sol",
      tier: "Mid-tier",
    },
    {
      id: "gpt-6-luna",
      name: "GPT-6 Luna",
      tier: "Smallest",
    },
  ],
  anthropic: [
    {
      id: "claude-fable-5-2",
      name: "Claude Fable 5.2",
      tier: "Flagship",
    },
    {
      id: "claude-sonnet-5-5",
      name: "Claude Sonnet 5.5",
      tier: "Mid-tier",
    },
    {
      id: "claude-haiku-5-5",
      name: "Claude Haiku 5.5",
      tier: "Smallest",
    },
  ],
  "google-gemini": [
    {
      id: "gemini-3.1-pro-preview",
      name: "Gemini 3.1 Pro",
      tier: "Flagship",
      availability: "Preview",
    },
    {
      id: "gemini-3.5-flash",
      name: "Gemini 3.5 Flash",
      tier: "Mid-tier",
    },
    {
      id: "gemini-3.1-flash-lite",
      name: "Gemini 3.1 Flash-Lite",
      tier: "Smallest",
    },
  ],
  mistral: [
    {
      id: "mistral-large-4",
      name: "Mistral Large 4",
      tier: "Flagship",
    },
    {
      id: "mistral-small-2603",
      name: "Mistral Small 4",
      tier: "Mid-tier",
    },
    {
      id: "ministral-3b-2512",
      name: "Ministral 3B",
      tier: "Smallest",
    },
  ],
  deepseek: [
    {
      id: "deepseek-v4-pro",
      name: "DeepSeek V4 Pro",
      tier: "Flagship",
    },
    {
      id: "deepseek-flash",
      name: "DeepSeek V4.1 Flash",
      tier: "Smallest",
    },
  ],
  groq: [
    {
      id: "openai/gpt-oss-120b",
      name: "GPT-OSS 120B",
      tier: "Flagship",
    },
    {
      id: "qwen/qwen3.8-27b",
      name: "Qwen 3.8 27B",
      tier: "Mid-tier",
      availability: "Preview",
    },
    {
      id: "openai/gpt-oss-20b",
      name: "GPT-OSS 20B",
      tier: "Smallest",
    },
  ],
};

const createEmptyWorkload = (id: number): Workload => ({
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
});

const isValidInteger = (value: string, min: number) => {
  const number = Number(value);

  return value.trim() !== "" && Number.isInteger(number) && number >= min;
};

const isValidPercentage = (value: string) => {
  const number = Number(value);

  return (
    value.trim() !== "" &&
    Number.isFinite(number) &&
    number >= 0 &&
    number <= 100
  );
};

export default function Home() {
  const [workloads, setWorkloads] = useState<Workload[]>([
    createEmptyWorkload(1),
  ]);

  const [isLoaded, setIsLoaded] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);
  const [isValid, setIsValid] = useState(false);

  // Load saved workloads from Local Storage
  useEffect(() => {
    try {
      const savedWorkloads = localStorage.getItem("llm-workloads");

      if (savedWorkloads) {
        const parsedWorkloads = JSON.parse(savedWorkloads);

        if (Array.isArray(parsedWorkloads) && parsedWorkloads.length > 0) {
          setWorkloads(parsedWorkloads);
        }
      }
    } catch {
      console.error("Unable to load saved workloads.");
    }

    setIsLoaded(true);
  }, []);

  // Save workloads whenever they change
  useEffect(() => {
    if (isLoaded) {
      try {
        localStorage.setItem("llm-workloads", JSON.stringify(workloads));
      } catch {
        console.error("Unable to save workloads.");
      }
    }
  }, [workloads, isLoaded]);

  const addWorkload = () => {
    const nextId = Math.max(...workloads.map((workload) => workload.id), 0) + 1;

    setWorkloads([...workloads, createEmptyWorkload(nextId)]);
    setErrors([]);
    setIsValid(false);
  };

  const removeWorkload = (id: number) => {
    if (workloads.length === 1) return;

    setWorkloads(workloads.filter((workload) => workload.id !== id));

    setErrors([]);
    setIsValid(false);
  };

  const updateWorkload = (id: number, field: keyof Workload, value: string) => {
    setWorkloads((currentWorkloads) =>
      currentWorkloads.map((workload) =>
        workload.id === id
          ? {
              ...workload,
              [field]: value,
              ...(field === "provider" ? { model: "" } : {}),
            }
          : workload,
      ),
    );

    setErrors([]);
    setIsValid(false);
  };

  const validateWorkloads = () => {
    const newErrors: string[] = [];

    workloads.forEach((workload, index) => {
      const number = index + 1;

      if (!workload.provider) {
        newErrors.push(`Workload ${number}: Select an AI Provider.`);
      }

      if (!workload.model) {
        newErrors.push(`Workload ${number}: Select an AI Model.`);
      } else if (
        workload.provider &&
        !MODEL_CATALOG[workload.provider]?.some(
          (model) => model.id === workload.model,
        )
      ) {
        newErrors.push(
          `Workload ${number}: Select a valid model for the chosen provider.`,
        );
      }

      if (!isValidInteger(workload.monthlyRequests, 1)) {
        newErrors.push(
          `Workload ${number}: Monthly Requests must be a whole number greater than or equal to 1.`,
        );
      }

      if (!isValidInteger(workload.inputTokens, 0)) {
        newErrors.push(
          `Workload ${number}: Average Input Tokens must be a non-negative whole number.`,
        );
      }

      if (!isValidInteger(workload.outputTokens, 0)) {
        newErrors.push(
          `Workload ${number}: Average Output Tokens must be a non-negative whole number.`,
        );
      }

      if (!workload.taskType) {
        newErrors.push(`Workload ${number}: Select a Task Type.`);
      }

      if (!workload.qualityRequirement) {
        newErrors.push(`Workload ${number}: Select a Quality Requirement.`);
      }

      if (!isValidPercentage(workload.repeatedPrefixShare)) {
        newErrors.push(
          `Workload ${number}: Repeated Prefix Share must be between 0 and 100.`,
        );
      }

      if (!isValidPercentage(workload.batchProcessingShare)) {
        newErrors.push(
          `Workload ${number}: Batch Processing Share must be between 0 and 100.`,
        );
      }
    });

    setErrors(newErrors);
    setIsValid(newErrors.length === 0);
  };

  const applyAIWorkloads = (extracted: Omit<Workload, "id">[]) => {
    setWorkloads((current) => {
      const isEmpty = (workload: Workload) =>
        !workload.provider &&
        !workload.model &&
        !workload.monthlyRequests &&
        !workload.inputTokens &&
        !workload.outputTokens &&
        !workload.taskType &&
        !workload.qualityRequirement;

      const firstEmptyIndex = current.findIndex(isEmpty);

      let updatedWorkloads = [...current];
      let remainingWorkloads = [...extracted];

      if (firstEmptyIndex !== -1 && remainingWorkloads.length > 0) {
        updatedWorkloads[firstEmptyIndex] = {
          ...remainingWorkloads[0],
          id: current[firstEmptyIndex].id,
        };

        remainingWorkloads.shift();
      }

      const startId =
        Math.max(...updatedWorkloads.map((workload) => workload.id), 0) + 1;

      const newWorkloads = remainingWorkloads.map((workload, index) => ({
        ...workload,
        id: startId + index,
      }));

      return [...updatedWorkloads, ...newWorkloads];
    });

    setErrors([]);
    setIsValid(false);
  };

  return (
    <main className="min-h-screen bg-slate-50 px-6 py-12">
      <div className="mx-auto max-w-4xl">
        <h1 className="text-3xl font-bold text-slate-900">
          LLM Cost Optimizer
        </h1>

        <p className="mt-2 text-slate-600">
          Understand your AI spending and find ways to reduce it.
        </p>
        <PlainEnglishIntake
          modelCatalog={MODEL_CATALOG}
          onApply={applyAIWorkloads}
        />

        <section className="mt-8 rounded-xl border bg-white p-6 shadow-sm">
          <h2 className="text-xl font-semibold text-slate-900">
            Add Your Workload
          </h2>

          <p className="mt-2 text-sm text-slate-600">
            Enter the details of your current AI model usage.
          </p>

          {workloads.map((workload, index) => (
            <div
              key={workload.id}
              className="mt-6 rounded-lg border border-slate-200 bg-slate-50 p-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold text-slate-800">
                  Workload {index + 1}
                </h3>

                <button
                  type="button"
                  onClick={() => removeWorkload(workload.id)}
                  disabled={workloads.length === 1}
                  className="rounded-lg border border-red-300 px-3 py-2 text-sm font-medium text-red-600 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Remove
                </button>
              </div>

              <div className="mt-4">
                <label className="mb-2 block text-sm font-medium text-slate-700">
                  AI Provider
                </label>

                <select
                  value={workload.provider}
                  onChange={(event) =>
                    updateWorkload(workload.id, "provider", event.target.value)
                  }
                  className="w-full rounded-lg border border-slate-300 bg-white p-3 text-slate-900"
                >
                  <option value="">Select a provider</option>
                  <option value="openai">OpenAI</option>
                  <option value="anthropic">Anthropic</option>
                  <option value="google-gemini">Google Gemini</option>
                  <option value="mistral">Mistral</option>
                  <option value="deepseek">DeepSeek</option>
                  <option value="groq">Groq</option>
                </select>
              </div>

              <div className="mt-4">
                <label className="mb-2 block text-sm font-medium text-slate-700">
                  AI Model
                </label>

                <select
                  value={workload.model}
                  onChange={(event) =>
                    updateWorkload(workload.id, "model", event.target.value)
                  }
                  disabled={!workload.provider}
                  className="w-full rounded-lg border border-slate-300 bg-white p-3 text-slate-900"
                >
                  <option value="">Select a model</option>

                  {(MODEL_CATALOG[workload.provider] || []).map((model) => (
                    <option key={model.id} value={model.id}>
                      {model.name} ({model.tier}
                      {model.availability ? ` · ${model.availability}` : ""})
                    </option>
                  ))}
                </select>

                {workload.provider === "deepseek" && (
                  <p className="mt-2 text-sm text-amber-700">
                    Only two current API models are included in the verified
                    DeepSeek catalog.
                  </p>
                )}
              </div>

              <div className="mt-4">
                <label className="mb-2 block text-sm font-medium text-slate-700">
                  Monthly Requests
                </label>

                <input
                  type="number"
                  min="1"
                  step="1"
                  value={workload.monthlyRequests}
                  onChange={(event) =>
                    updateWorkload(
                      workload.id,
                      "monthlyRequests",
                      event.target.value,
                    )
                  }
                  placeholder="e.g. 10000"
                  className="w-full rounded-lg border border-slate-300 bg-white p-3 text-slate-900"
                />
              </div>

              <div className="mt-4">
                <label className="mb-2 block text-sm font-medium text-slate-700">
                  Average Input Tokens
                </label>

                <input
                  type="number"
                  min="0"
                  step="1"
                  value={workload.inputTokens}
                  onChange={(event) =>
                    updateWorkload(
                      workload.id,
                      "inputTokens",
                      event.target.value,
                    )
                  }
                  placeholder="e.g. 1500"
                  className="w-full rounded-lg border border-slate-300 bg-white p-3 text-slate-900"
                />
              </div>

              <div className="mt-4">
                <label className="mb-2 block text-sm font-medium text-slate-700">
                  Average Output Tokens
                </label>

                <input
                  type="number"
                  min="0"
                  step="1"
                  value={workload.outputTokens}
                  onChange={(event) =>
                    updateWorkload(
                      workload.id,
                      "outputTokens",
                      event.target.value,
                    )
                  }
                  placeholder="e.g. 500"
                  className="w-full rounded-lg border border-slate-300 bg-white p-3 text-slate-900"
                />
              </div>

              <div className="mt-4">
                <label className="mb-2 block text-sm font-medium text-slate-700">
                  Task Type
                </label>

                <select
                  value={workload.taskType}
                  onChange={(event) =>
                    updateWorkload(workload.id, "taskType", event.target.value)
                  }
                  className="w-full rounded-lg border border-slate-300 bg-white p-3 text-slate-900"
                >
                  <option value="">Select task type</option>
                  <option value="chat">Chat</option>
                  <option value="classification">
                    Classification / Extraction
                  </option>
                  <option value="summarization">Summarisation</option>
                  <option value="code-generation">Code Generation</option>
                  <option value="rag">RAG / Q&A</option>
                  <option value="agentic">Agentic / Multi-step</option>
                </select>
              </div>

              <div className="mt-4">
                <label className="mb-2 block text-sm font-medium text-slate-700">
                  Quality Requirement
                </label>

                <select
                  value={workload.qualityRequirement}
                  onChange={(event) =>
                    updateWorkload(
                      workload.id,
                      "qualityRequirement",
                      event.target.value,
                    )
                  }
                  className="w-full rounded-lg border border-slate-300 bg-white p-3 text-slate-900"
                >
                  <option value="">Select quality requirement</option>
                  <option value="must-stay-frontier">Must stay frontier</option>
                  <option value="good-enough">Good enough is fine</option>
                  <option value="cheapest-that-works">
                    Cheapest that works
                  </option>
                </select>
              </div>

              <div className="mt-4">
                <label className="mb-2 block text-sm font-medium text-slate-700">
                  Repeated Prefix Share (%)
                </label>

                <input
                  type="number"
                  min="0"
                  max="100"
                  step="1"
                  value={workload.repeatedPrefixShare}
                  onChange={(event) =>
                    updateWorkload(
                      workload.id,
                      "repeatedPrefixShare",
                      event.target.value,
                    )
                  }
                  placeholder="e.g. 40"
                  className="w-full rounded-lg border border-slate-300 bg-white p-3 text-slate-900"
                />

                <p className="mt-2 text-sm text-slate-500">
                  Percentage of input tokens that repeat across requests.
                </p>
              </div>

              <div className="mt-4">
                <label className="mb-2 block text-sm font-medium text-slate-700">
                  Batch Processing Share (%)
                </label>

                <input
                  type="number"
                  min="0"
                  max="100"
                  step="1"
                  value={workload.batchProcessingShare}
                  onChange={(event) =>
                    updateWorkload(
                      workload.id,
                      "batchProcessingShare",
                      event.target.value,
                    )
                  }
                  placeholder="e.g. 30"
                  className="w-full rounded-lg border border-slate-300 bg-white p-3 text-slate-900"
                />

                <p className="mt-2 text-sm text-slate-500">
                  Percentage of requests that can wait up to 24 hours for batch
                  processing.
                </p>
              </div>
            </div>
          ))}

          <div className="mt-8">
            <button
              type="button"
              onClick={addWorkload}
              className="rounded-lg bg-blue-600 px-5 py-3 font-medium text-white hover:bg-blue-700"
            >
              + Add Another Workload
            </button>

            <p className="mt-3 text-sm text-slate-600">
              Total Workloads: {workloads.length}
            </p>
          </div>

          <div className="mt-6">
            <button
              type="button"
              onClick={validateWorkloads}
              className="rounded-lg bg-slate-900 px-5 py-3 font-medium text-white hover:bg-slate-700"
            >
              Validate Workloads
            </button>
          </div>

          {errors.length > 0 && (
            <div className="mt-5 rounded-lg border border-red-300 bg-red-50 p-4">
              <h3 className="font-semibold text-red-800">
                Please fix the following errors:
              </h3>

              <ul className="mt-2 list-inside list-disc text-sm text-red-700">
                {errors.map((error, index) => (
                  <li key={index}>{error}</li>
                ))}
              </ul>
            </div>
          )}

          {isValid && (
            <p className="mt-5 rounded-lg border border-green-300 bg-green-50 p-4 font-medium text-green-700">
              All workloads are valid!
            </p>
          )}
        </section>
      </div>
    </main>
  );
}
