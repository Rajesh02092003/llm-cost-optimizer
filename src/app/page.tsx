"use client";

import { useState } from "react";
export default function Home() {
  const [provider, setProvider] = useState("");
  const [model, setModel] = useState("");
  const [monthlyRequests, setMonthlyRequests] = useState("");
  const [inputTokens, setInputTokens] = useState("");
  const [outputTokens, setOutputTokens] = useState("");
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
          <div className="mt-6">
            <label className="mb-2 block text-sm font-medium text-slate-700">
              AI Provider
            </label>

            <select
              className="w-full rounded-lg border border-slate-300 bg-slate-100 p-3 text-slate-900 focus:border-blue-500 focus:outline-none"
              value={provider}
              onChange={(event) => {
                setProvider(event.target.value);
                setModel("");
              }}
            >
              <option value="" className="bg-slate-800 text-white">
                Select a provider
              </option>
              <option value="openai" className="bg-slate-800 text-white">
                OpenAI
              </option>
              <option value="anthropic" className="bg-slate-800 text-white">
                Anthropic
              </option>
              <option value="google-gemini" className="bg-slate-800 text-white">
                Google Gemini
              </option>
              <option value="mistral" className="bg-slate-800 text-white">
                Mistral
              </option>
              <option value="deepseek" className="bg-slate-800 text-white">
                DeepSeek
              </option>
              <option value="groq" className="bg-slate-800 text-white">
                Groq
              </option>
            </select>
            <p className="mt-2 text-sm text-slate-600">
              Selected Provider: {provider || "None"}
            </p>
          </div>
          <div className="mt-6">
            <label className="mb-2 block text-sm font-medium text-slate-700">
              AI Model
            </label>

            <select
              value={model}
              onChange={(event) => setModel(event.target.value)}
              disabled={!provider}
              className="w-full rounded-lg border border-slate-300 bg-slate-100 p-3 text-slate-900 focus:border-blue-500 focus:outline-none"
            >
              <option value="">Select a model</option>

              {provider === "openai" && (
                <>
                  <option value="gpt-5">GPT-5</option>
                  <option value="gpt-5-mini">GPT-5 Mini</option>
                  <option value="gpt-5-nano">GPT-5 Nano</option>
                </>
              )}

              {provider === "anthropic" && (
                <>
                  <option value="claude-opus">Claude Opus</option>
                  <option value="claude-sonnet">Claude Sonnet</option>
                  <option value="claude-haiku">Claude Haiku</option>
                </>
              )}

              {provider === "google-gemini" && (
                <>
                  <option value="gemini-pro">Gemini Pro</option>
                  <option value="gemini-flash">Gemini Flash</option>
                  <option value="gemini-flash-lite">Gemini Flash Lite</option>
                </>
              )}

              {provider === "mistral" && (
                <>
                  <option value="mistral-large">Mistral Large</option>
                  <option value="mistral-small">Mistral Small</option>
                  <option value="ministral">Ministral</option>
                </>
              )}

              {provider === "deepseek" && (
                <>
                  <option value="deepseek-reasoner">DeepSeek Reasoner</option>
                  <option value="deepseek-chat">DeepSeek Chat</option>
                  <option value="deepseek-lite">DeepSeek Lite</option>
                </>
              )}

              {provider === "groq" && (
                <>
                  <option value="llama-70b">Llama 70B</option>
                  <option value="llama-8b">Llama 8B</option>
                  <option value="llama-small">Llama Small</option>
                </>
              )}
            </select>
          </div>
          <div className="mt-6">
            <label className="mb-2 block text-sm font-medium text-slate-700">
              Monthly Requests
            </label>
            <input
              value={monthlyRequests}
              onChange={(event) => setMonthlyRequests(event.target.value)}
              type="number"
              min="1"
              placeholder="e.g. 10000"
              className="w-full rounded-lg border border-slate-300 bg-white p-3 text-slate-900"
            />
          </div>
          <div className="mt-6">
            <label className="mb-2 block text-sm font-medium text-slate-700">
              Average Input Tokens
            </label>

            <input
              type="number"
              min="0"
              value={inputTokens}
              onChange={(event) => setInputTokens(event.target.value)}
              placeholder="e.g. 1500"
              className="w-full rounded-lg border border-slate-300 bg-white p-3 text-slate-900"
            />
          </div>

          <div className="mt-6">
            <label className="mb-2 block text-sm font-medium text-slate-700">
              Average Output Tokens
            </label>

            <input
              type="number"
              min="0"
              value={outputTokens}
              onChange={(event) => setOutputTokens(event.target.value)}
              placeholder="e.g. 500"
              className="w-full rounded-lg border border-slate-300 bg-white p-3 text-slate-900"
            />
          </div>
        </section>
      </div>
    </main>
  );
}
