"use client";

import { useEffect, useState } from "react";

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
      localStorage.setItem("llm-workloads", JSON.stringify(workloads));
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
      }

      if (!workload.monthlyRequests.trim()) {
        newErrors.push(`Workload ${number}: Enter Monthly Requests.`);
      } else if (
        !Number.isFinite(Number(workload.monthlyRequests)) ||
        Number(workload.monthlyRequests) < 1
      ) {
        newErrors.push(
          `Workload ${number}: Monthly Requests must be at least 1.`,
        );
      }

      if (!workload.inputTokens.trim()) {
        newErrors.push(`Workload ${number}: Enter Average Input Tokens.`);
      } else if (
        !Number.isFinite(Number(workload.inputTokens)) ||
        Number(workload.inputTokens) < 0
      ) {
        newErrors.push(
          `Workload ${number}: Average Input Tokens cannot be negative.`,
        );
      }

      if (!workload.outputTokens.trim()) {
        newErrors.push(`Workload ${number}: Enter Average Output Tokens.`);
      } else if (
        !Number.isFinite(Number(workload.outputTokens)) ||
        Number(workload.outputTokens) < 0
      ) {
        newErrors.push(
          `Workload ${number}: Average Output Tokens cannot be negative.`,
        );
      }

      if (!workload.taskType) {
        newErrors.push(`Workload ${number}: Select a Task Type.`);
      }

      if (!workload.qualityRequirement) {
        newErrors.push(`Workload ${number}: Select a Quality Requirement.`);
      }

      if (!workload.repeatedPrefixShare.trim()) {
        newErrors.push(`Workload ${number}: Enter Repeated Prefix Share.`);
      } else if (
        !Number.isFinite(Number(workload.repeatedPrefixShare)) ||
        Number(workload.repeatedPrefixShare) < 0 ||
        Number(workload.repeatedPrefixShare) > 100
      ) {
        newErrors.push(
          `Workload ${number}: Repeated Prefix Share must be between 0 and 100.`,
        );
      }

      if (!workload.batchProcessingShare.trim()) {
        newErrors.push(`Workload ${number}: Enter Batch Processing Share.`);
      } else if (
        !Number.isFinite(Number(workload.batchProcessingShare)) ||
        Number(workload.batchProcessingShare) < 0 ||
        Number(workload.batchProcessingShare) > 100
      ) {
        newErrors.push(
          `Workload ${number}: Batch Processing Share must be between 0 and 100.`,
        );
      }
    });

    setErrors(newErrors);
    setIsValid(newErrors.length === 0);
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

        <section className="mt-8 rounded-xl border bg-white p-6 shadow-sm">
          <h2 className="text-xl font-semibold text-slate-900">
            Add Your Workload
          </h2>

          <p className="mt-2 text-sm text-slate-600">
            Enter the details of your current AI model usage.
          </p>

          {workloads.map((workload) => (
            <div
              key={workload.id}
              className="mt-6 rounded-lg border border-slate-200 bg-slate-50 p-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold text-slate-800">
                  Workload {workload.id}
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

                  {workload.provider === "openai" && (
                    <>
                      <option value="gpt-5">GPT-5</option>
                      <option value="gpt-5-mini">GPT-5 Mini</option>
                      <option value="gpt-5-nano">GPT-5 Nano</option>
                    </>
                  )}

                  {workload.provider === "anthropic" && (
                    <>
                      <option value="claude-opus">Claude Opus</option>
                      <option value="claude-sonnet">Claude Sonnet</option>
                      <option value="claude-haiku">Claude Haiku</option>
                    </>
                  )}

                  {workload.provider === "google-gemini" && (
                    <>
                      <option value="gemini-pro">Gemini Pro</option>
                      <option value="gemini-flash">Gemini Flash</option>
                      <option value="gemini-flash-lite">
                        Gemini Flash Lite
                      </option>
                    </>
                  )}

                  {workload.provider === "mistral" && (
                    <>
                      <option value="mistral-large">Mistral Large</option>
                      <option value="mistral-small">Mistral Small</option>
                      <option value="ministral">Ministral</option>
                    </>
                  )}

                  {workload.provider === "deepseek" && (
                    <>
                      <option value="deepseek-reasoner">
                        DeepSeek Reasoner
                      </option>
                      <option value="deepseek-chat">DeepSeek Chat</option>
                      <option value="deepseek-lite">DeepSeek Lite</option>
                    </>
                  )}

                  {workload.provider === "groq" && (
                    <>
                      <option value="llama-70b">Llama 70B</option>
                      <option value="llama-8b">Llama 8B</option>
                      <option value="llama-small">Llama Small</option>
                    </>
                  )}
                </select>
              </div>

              <div className="mt-4">
                <label className="mb-2 block text-sm font-medium text-slate-700">
                  Monthly Requests
                </label>
                <input
                  type="number"
                  min="1"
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
