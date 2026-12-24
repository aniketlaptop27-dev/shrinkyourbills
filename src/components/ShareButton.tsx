"use client";

import { useState } from "react";
import type { Workload } from "@/lib/workload";

export default function ShareButton({ workload }: { workload: Workload }) {
  const [url, setUrl] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function share() {
    setBusy(true);
    setMessage(null);
    try {
      const res = await fetch("/api/report", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ workload }),
      });
      const data = (await res.json()) as { url?: string; error?: string };
      if (!res.ok || !data.url) {
        setMessage(data.error ?? "Couldn't create a link. Please try again.");
        return;
      }
      setUrl(data.url);
      setMessage((await copyText(data.url)) ? "Link copied." : "Link ready. Use the Copy button.");
    } catch {
      setMessage("Couldn't reach the server. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function copyAgain() {
    if (!url) return;
    setMessage((await copyText(url)) ? "Link copied." : "Couldn't copy automatically. Select the link and copy it.");
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={share}
          disabled={busy}
          className="rounded-lg border border-zinc-300 px-4 py-2 text-sm font-semibold text-zinc-900 hover:border-zinc-500 disabled:text-zinc-500"
        >
          {busy ? "Creating link\u2026" : "Get a shareable link"}
        </button>
        <span className="text-xs text-zinc-600">Use-case names are removed from shared links.</span>
      </div>
      {url && (
        <div className="flex flex-wrap items-center gap-3">
          <a href={url} className="break-all text-sm font-medium text-emerald-800 underline underline-offset-4">
            {url}
          </a>
          <button
            type="button"
            onClick={copyAgain}
            className="rounded-lg border border-zinc-300 px-3 py-1 text-sm font-semibold text-zinc-900 hover:border-zinc-500"
          >
            Copy
          </button>
        </div>
      )}
      {message && (
        <p role="status" className="text-sm text-zinc-700">
          {message}
        </p>
      )}
    </div>
  );
}

/** Copies text to the clipboard; false when the browser blocks it (no permission, insecure page). */
async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}
