"use client";

import { useState } from "react";
import type { WorkloadInput } from "@/lib/cost_engine";

type Answer = { model: string; text: string; truncated: boolean };

export default function SpotCheck({ workload }: { workload: WorkloadInput & { id: number } }) {
  const [answers, setAnswers] = useState<Answer[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  return <details className="my-5 rounded-xl border border-blue-200 bg-blue-50 p-4">
    <summary className="cursor-pointer font-semibold text-blue-800">Compare live answers · Groq</summary>
    <p className="my-3">Both models receive the same prompt through Groq. Leave out private data.
      Quality can vary across runs. One sample cannot establish accuracy. Up to two comparisons per hour.</p>
    <form onSubmit={async event => {
      event.preventDefault();
      if (busy) return;
      const prompt = new FormData(event.currentTarget).get("prompt");
      setBusy(true);
      setError("");
      setAnswers([]);
      try {
        const response = await fetch("/api/spot-check", {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ prompt, workload: { ...workload, id: undefined } }),
          signal: AbortSignal.timeout(30000),
        });
        const data = await response.json();
        if (response.ok) setAnswers(data.answers);
        else setError(data.error || "Comparison unavailable.");
      } catch {
        setError("Could not complete the comparison. Your estimate is unchanged.");
      } finally {
        setBusy(false);
      }
    }}>
      <label>Sample prompt (600 characters maximum)
        <textarea name="prompt" className="mt-2 block w-full rounded-lg border p-3" required
          maxLength={600} readOnly={busy} onChange={() => { setAnswers([]); setError(""); }} />
      </label>
      <button className="mt-3 rounded-lg bg-blue-700 px-4 py-2 font-semibold text-white hover:bg-blue-800 disabled:opacity-60"
        disabled={busy}>{busy ? "Comparing…" : "Send to both models"}</button>
    </form>
    <div aria-live="polite" className="grid gap-4 md:grid-cols-2">
      {error && <p className="mt-3">{error}</p>}
      {answers.map((a, i) => <div key={a.model} className="mt-3 min-w-0 rounded-lg bg-white p-4">
        <strong>{i ? "Recommended" : "Current"} · {a.model}</strong>
        <p className="mt-2 whitespace-pre-wrap">{a.text}</p>
        {a.truncated && <p>Output limit reached.</p>}
      </div>)}
    </div>
  </details>;
}
