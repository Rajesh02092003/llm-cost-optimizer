"use client";

import { useState } from "react";

export default function ShareReport({ url }: { url: string }) {
  const [status, setStatus] = useState("");
  const [manual, setManual] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setManual(false);
      setStatus("Link copied.");
    } catch {
      setManual(true);
      setStatus("Copy the report link manually.");
    }
  }
  return (
    <div className="mt-4 text-sm">
      <div className="flex flex-wrap items-center gap-4">
        <a href={url} className="font-semibold text-blue-800 underline">Open shared report</a>
        <button type="button" onClick={copy} className="rounded-lg border border-blue-700 bg-white px-4 py-2 font-semibold text-blue-800">Copy link</button>
        <span role="status">{status}</span>
      </div>
      {manual && <input aria-label="Report link" readOnly value={url}
        onFocus={event => event.currentTarget.select()}
        className="mt-2 w-full rounded border border-slate-400 bg-white p-2 text-base text-slate-900" />}
      <p className="mt-2 text-slate-700">Anyone with this link can view models, volumes and costs.</p>
    </div>
  );
}
