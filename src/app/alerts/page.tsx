"use client";

import { useState } from "react";

export default function AlertsPage() {
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(action: "subscribe" | "stop") {
    if (busy) return;
    setBusy(true);
    try {
      const response = await fetch("/api/alerts", { method: "POST", redirect: "error",
        headers: { Authorization: "Bearer " + location.hash.slice(1), "X-Alert-Action": action } });
      if (!response.ok) throw new Error();
      setMessage(action === "stop" ? "Alerts stopped for this report. An email already in transit may arrive."
        : "Subscribed. We’ll email you if a reviewed price update changes estimated monthly savings.");
    } catch {
      setMessage("Could not confirm the change. Use the original private email link. A stopped report cannot be reactivated.");
    } finally {
      setBusy(false);
    }
  }
  return <main className="mx-auto my-12 max-w-xl rounded-xl border border-slate-200 bg-white p-6 text-slate-800">
    <h1 className="text-2xl font-bold">TokenTuner price alerts</h1>
    <p className="my-4">Subscribe to let TokenTuner periodically recalculate this saved report using reviewed prices for your models and eligible alternatives. We’ll email the report recipient when estimated monthly savings change. The baseline starts when you subscribe.</p>
    <p className="mb-5">Keep this link private. Stopping alerts is permanent for this report. You can save a new report to subscribe again.</p>
    <div className="flex flex-wrap gap-3">
      <button disabled={busy} className="rounded-lg bg-blue-700 px-4 py-3 font-semibold text-white" onClick={() => submit("subscribe")}>Subscribe to price alerts</button>
      <button disabled={busy} className="rounded-lg border px-4 py-3 font-semibold" onClick={() => submit("stop")}>Unsubscribe</button>
    </div>
    <p role="status" className="mt-4">{busy ? "Updating…" : message}</p>
  </main>;
}
