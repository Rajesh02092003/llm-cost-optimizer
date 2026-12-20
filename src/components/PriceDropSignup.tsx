"use client";

import { useState, type FormEvent } from "react";

export default function PriceDropSignup({ models }: { models: string[] }) {
  const [status, setStatus] = useState<"idle" | "saving" | "saved">("idle");
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (status !== "idle") return;
    const email = new FormData(event.currentTarget).get("email");
    setStatus("saving");
    setError("");
    try {
      const response = await fetch("/api/price-drop", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, models: [...new Set(models)] }),
        signal: AbortSignal.timeout(10000),
      });
      if (response.ok && (await response.json()).saved === true) {
        setStatus("saved");
        return;
      }
      setError(response.status === 400 ? "Check your email address and try again."
        : response.status === 429 ? "Too many attempts. Try again in an hour."
        : "Could not confirm your signup. Please try again later.");
    } catch {
      setError("Could not confirm your signup. Please try again later.");
    }
    setStatus("idle");
  }

  return (
    <div className="mt-4">
      <p role="status" className="font-semibold text-green-800">
        {status === "saved" && "Price-drop signup recorded for this stack. Email alerts are not active yet."}
      </p>
      {status !== "saved" && (
        <form onSubmit={submit}>
          <label htmlFor="price-drop-email" className="font-semibold">Email for price drops</label>
          <p id="signup-info" className="my-1">We’ll save your email and current model names only. Email alerts aren’t active yet.</p>
          <div className="flex flex-wrap gap-2">
            <input id="price-drop-email" name="email" type="email" autoComplete="email"
              maxLength={254} required readOnly={status === "saving"} aria-describedby="signup-info"
              className="w-full min-w-0 rounded-lg border border-slate-400 p-3 text-base sm:flex-1" />
            <button type="submit" disabled={status === "saving"}
              className="rounded-lg bg-blue-700 px-4 py-3 font-semibold text-white hover:bg-blue-800">
              {status === "saving" ? "Saving…" : "Tell me when prices drop for my stack"}
            </button>
          </div>
          {error && <p role="alert" className="mt-2 text-red-800">{error}</p>}
        </form>
      )}
    </div>
  );
}
