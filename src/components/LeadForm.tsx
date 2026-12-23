"use client";

import { useState } from "react";
import type { Workload } from "@/lib/workload";

type State =
  | { kind: "idle" }
  | { kind: "busy" }
  | { kind: "done"; emailSent: boolean; url: string }
  | { kind: "error"; message: string };

export default function LeadForm({ workload, priceAlert }: { workload: Workload; priceAlert: boolean }) {
  const [email, setEmail] = useState("");
  const [state, setState] = useState<State>({ kind: "idle" });

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setState({ kind: "busy" });
    try {
      const res = await fetch("/api/lead", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, kind: priceAlert ? "price_alert" : "report", workload }),
      });
      const data = (await res.json()) as { error?: string; url?: string; emailSent?: boolean };
      if (!res.ok || !data.url) {
        setState({ kind: "error", message: data.error ?? "Something went wrong. Please try again." });
        return;
      }
      setState({ kind: "done", emailSent: Boolean(data.emailSent), url: data.url });
    } catch {
      setState({ kind: "error", message: "Couldn't reach the server. Please try again." });
    }
  }

  if (state.kind === "done") {
    return (
      <p role="status" className="rounded-lg border border-emerald-700 bg-emerald-50 px-4 py-3 text-sm text-emerald-950">
        {state.emailSent
          ? priceAlert
            ? "You're on the list. Check your inbox for a confirmation."
            : "Sent. Check your inbox for your report."
          : "You're signed up. Email delivery is still being set up, so here is your report link for now: "}
        {!state.emailSent && (
          <a href={state.url} className="font-medium underline underline-offset-4">
            {state.url}
          </a>
        )}
      </p>
    );
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-2">
      <label htmlFor="lead-email" className="text-sm font-medium text-zinc-800">
        {priceAlert ? "Tell me when prices drop" : "Email me this report"}
      </label>
      <div className="flex flex-col gap-2 sm:flex-row">
        <input
          id="lead-email"
          type="email"
          required
          maxLength={254}
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@company.com"
          className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-base text-zinc-900 placeholder:text-zinc-500 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/30"
        />
        <button
          type="submit"
          disabled={state.kind === "busy"}
          className="shrink-0 rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800 disabled:bg-zinc-400"
        >
          {state.kind === "busy" ? "Sending\u2026" : priceAlert ? "Notify me" : "Email it to me"}
        </button>
      </div>
      <p className="text-xs text-zinc-600">One email now{priceAlert ? ", then only when prices drop" : ""}. No spam.</p>
      {state.kind === "error" && (
        <p role="alert" className="text-sm text-red-700">
          {state.message}
        </p>
      )}
    </form>
  );
}
