"use client";

import { useState } from "react";
import { IntakeReplySchema, MAX_INTAKE_CHARS, type IntakeLine } from "@/lib/intake";

const EXAMPLE =
  "We run a customer support chatbot on GPT-6.3 Astra, about 3,000 conversations a day. " +
  "Each has a 2,000-token system prompt. We also summarise 20k documents a month overnight with Claude Sonnet 5.5.";

export default function IntakeBox({ onFilled }: { onFilled: (lines: IntakeLine[], notes?: string) => void }) {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/intake", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
      });
      const data: unknown = await res.json();
      if (!res.ok) {
        const msg = (data as { error?: unknown }).error;
        setError(typeof msg === "string" ? msg : "Something went wrong. Please use the form below.");
        return;
      }
      // Validate again on the client: never trust a network reply.
      const reply = IntakeReplySchema.safeParse(data);
      if (!reply.success) {
        setError("The reply didn't look right. Please use the form below.");
        return;
      }
      onFilled(reply.data.lines, reply.data.notes);
      setText("");
    } catch {
      setError("Couldn't reach the server. Please use the form below.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section aria-labelledby="intake-heading" className="rounded-2xl border border-zinc-200 bg-zinc-50 p-5 sm:p-6">
      <h2 id="intake-heading" className="text-lg font-semibold">
        Describe it in plain English
      </h2>
      <p className="mt-1 text-sm text-zinc-700">
        We&apos;ll fill in the form for you. You review every number before anything is calculated.
      </p>
      <form onSubmit={submit} className="mt-4 flex flex-col gap-3">
        <label htmlFor="intake-text" className="sr-only">
          Describe your LLM usage
        </label>
        <textarea
          id="intake-text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          maxLength={MAX_INTAKE_CHARS}
          rows={4}
          placeholder={EXAMPLE}
          className="w-full resize-y rounded-lg border border-zinc-300 bg-white px-3 py-2 text-base text-zinc-900 placeholder:text-zinc-500 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/30"
        />
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs text-zinc-600">
            {text.length}/{MAX_INTAKE_CHARS} characters
          </span>
          <button
            type="submit"
            disabled={busy || text.trim().length < 10}
            className="rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800 disabled:cursor-not-allowed disabled:bg-zinc-400"
          >
            {busy ? "Reading\u2026" : "Fill the form for me"}
          </button>
        </div>
        {error && (
          <p role="alert" className="text-sm text-red-700">
            {error}
          </p>
        )}
      </form>
    </section>
  );
}
