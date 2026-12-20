"use client";

import { useRef, useState, type FormEvent } from "react";
import type { WorkloadInput } from "@/lib/cost_engine";
import { spendBands } from "@/lib/lead-schema";

const field = "mt-1 block w-full min-w-0 rounded-lg border border-slate-400 bg-white px-3 py-2 text-base font-normal text-slate-900";

export default function LeadCaptureForm({ workloads }: { workloads: WorkloadInput[] }) {
  const attempt = useRef<{ payload: string; id: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [accepted, setAccepted] = useState(false);
  const [message, setMessage] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || accepted) return;
    const form = new FormData(event.currentTarget);
    const data = {
      email: form.get("email"), companyName: form.get("companyName"), role: form.get("role"),
      monthlySpendBand: form.get("monthlySpendBand") || null,
      workloads: workloads.map(w => ({
        provider: w.provider, model: w.model, monthlyRequests: w.monthlyRequests,
        inputTokens: w.inputTokens, outputTokens: w.outputTokens, taskType: w.taskType,
        qualityRequirement: w.qualityRequirement, repeatedPrefixShare: w.repeatedPrefixShare,
        batchProcessingShare: w.batchProcessingShare,
      })),
    };
    setBusy(true);
    setMessage("Saving your report…");
    try {
      const payload = JSON.stringify(data);
      if (attempt.current?.payload !== payload) attempt.current = { payload, id: crypto.randomUUID() };
      const response = await fetch("/api/leads", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...data, submissionId: attempt.current.id }),
        signal: AbortSignal.timeout(45000),
      });
      const result = await response.json();
      if (response.ok && result.saved && result.emailStatus === "accepted") {
        setAccepted(true);
        setMessage("Report saved and accepted for email delivery. Check your inbox.");
      } else if (result.saved) {
        setMessage("Report saved. Email acceptance is unconfirmed. Retry in a minute with the same details.");
      } else {
        setMessage(result.error || "Could not confirm your submission. Please retry.");
      }
    } catch {
      setMessage("Could not confirm your submission. Retry with the same details.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="mt-8 rounded-lg border border-slate-300 bg-slate-50 p-4 text-slate-900">
      <h3 className="text-lg font-bold">Save your report (optional)</h3>
      <p className="mt-1 text-sm text-slate-700">We’ll save your details and workloads and email a private link. This won’t sign you up for alerts.</p>
      <fieldset disabled={busy || accepted} className="mt-4 grid min-w-0 gap-4 text-sm font-semibold sm:grid-cols-2">
        <label className="min-w-0">Email address (required)
          <input className={field} name="email" autoComplete="email" type="email" maxLength={254} required />
        </label>
        <label className="min-w-0">Company name (optional)
          <input className={field} name="companyName" autoComplete="organization" maxLength={120} />
        </label>
        <label className="min-w-0">Role (optional)
          <input className={field} name="role" autoComplete="organization-title" maxLength={100} />
        </label>
        <label className="min-w-0">Monthly LLM spend (optional)
          <select className={field} name="monthlySpendBand">
            <option value="">Select a range</option>
            {spendBands.map(band => <option key={band}>{band}</option>)}
          </select>
        </label>
        <button type="submit" className="rounded-lg bg-blue-700 px-4 py-3 text-base text-white hover:bg-blue-800 disabled:bg-slate-600">
          {busy ? "Saving…" : accepted ? "Report saved" : "Email my report"}
        </button>
      </fieldset>
      <p role="status" className="mt-2 text-sm font-medium">{message}</p>
    </form>
  );
}
