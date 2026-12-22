"use client";

import { getModel, MODELS, PROVIDERS, type Provider } from "@/lib/pricing";
import { freshLine, newId, toWorkloadLine, type FormLine } from "@/lib/storage";
import { QUALITY_LABELS, QUALITY_LEVELS, TASK_LABELS, TASK_TYPES, WorkloadLineSchema } from "@/lib/workload";

const PROVIDER_LABELS: Record<Provider, string> = {
  openai: "OpenAI",
  anthropic: "Anthropic",
  google: "Google",
  mistral: "Mistral",
  deepseek: "DeepSeek",
  groq: "Groq (open-weight)",
};

const MAX_LINES = 10;

const input =
  "w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-base text-zinc-900 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/30";

type Props = { lines: FormLine[]; onChange: (lines: FormLine[]) => void };

export default function WorkloadForm({ lines, onChange }: Props) {
  function update(id: string, field: keyof FormLine, value: unknown) {
    onChange(
      lines.map((l) =>
        l.id === id ? { ...l, [field]: value, inferred: l.inferred.filter((f) => f !== field) } : l,
      ),
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {lines.map((line, i) => (
        <LineCard
          key={line.id}
          line={line}
          index={i}
          canRemove={lines.length > 1}
          onField={(f, v) => update(line.id, f, v)}
          onRemove={() => onChange(lines.filter((l) => l.id !== line.id))}
          onDuplicate={() =>
            lines.length < MAX_LINES &&
            onChange([...lines.slice(0, i + 1), { ...line, id: newId(), label: `${line.label} (copy)`.slice(0, 80) }, ...lines.slice(i + 1)])
          }
          canDuplicate={lines.length < MAX_LINES}
        />
      ))}
      {lines.length < MAX_LINES && (
        <button
          type="button"
          onClick={() => onChange([...lines, freshLine()])}
          className="self-start rounded-lg border border-dashed border-zinc-400 px-4 py-2 text-sm font-medium text-zinc-700 hover:border-zinc-600 hover:text-zinc-900"
        >
          + Add another use case
        </button>
      )}
    </div>
  );
}

function LineCard({
  line,
  index,
  canRemove,
  canDuplicate,
  onField,
  onRemove,
  onDuplicate,
}: {
  line: FormLine;
  index: number;
  canRemove: boolean;
  canDuplicate: boolean;
  onField: (field: keyof FormLine, value: unknown) => void;
  onRemove: () => void;
  onDuplicate: () => void;
}) {
  const result = WorkloadLineSchema.safeParse(toWorkloadLine(line));
  const errors: Record<string, string> = {};
  if (!result.success) {
    for (const issue of result.error.issues) {
      const key = String(issue.path[0]);
      errors[key] ??= friendly(key, issue.message);
    }
  }
  const provider = getModel(line.modelId).provider;
  const id = (f: string) => `${line.id}-${f}`;

  function Field({ name, label, hint, children }: { name: string; label: string; hint?: string; children: React.ReactNode }) {
    const guessed = line.inferred.includes(name);
    return (
      <div className="flex flex-col gap-1">
        <label htmlFor={id(name)} className="flex items-center gap-2 text-sm font-medium text-zinc-800">
          {label}
          {guessed && (
            <span className="rounded bg-amber-100 px-1.5 py-0.5 text-xs font-semibold text-amber-900">AI guess</span>
          )}
        </label>
        {children}
        {hint && !errors[name] && (
          <p id={id(`${name}-hint`)} className="text-xs text-zinc-600">
            {hint}
          </p>
        )}
        {errors[name] && (
          <p id={id(`${name}-error`)} className="text-xs font-medium text-red-700">
            {errors[name]}
          </p>
        )}
      </div>
    );
  }

  const describedBy = (name: string) => (errors[name] ? id(`${name}-error`) : undefined);
  const num = (v: string) => (v === "" ? 0 : Number(v));

  return (
    <fieldset className="rounded-2xl border border-zinc-200 p-4 sm:p-5">
      <legend className="px-1 text-sm font-semibold text-zinc-700">Use case {index + 1}</legend>
      <div className="grid gap-4 sm:grid-cols-2">
        {Field({
          name: "label",
          label: "Name",
          children: (
            <input
              id={id("label")}
              className={input}
              value={line.label}
              maxLength={80}
              onChange={(e) => onField("label", e.target.value)}
              aria-invalid={!!errors.label}
              aria-describedby={describedBy("label")}
            />
          ),
        })}
        <div className="grid grid-cols-2 gap-3">
          <div className="flex flex-col gap-1">
            <label htmlFor={id("provider")} className="text-sm font-medium text-zinc-800">
              Provider
            </label>
            <select
              id={id("provider")}
              className={input}
              value={provider}
              onChange={(e) => {
                const p = e.target.value as Provider;
                const options = MODELS.filter((m) => m.provider === p);
                const pick = options.find((m) => m.sizeClass === "mid") ?? options[0];
                onField("modelId", pick.id);
              }}
            >
              {PROVIDERS.map((p) => (
                <option key={p} value={p}>
                  {PROVIDER_LABELS[p]}
                </option>
              ))}
            </select>
          </div>
          {Field({
            name: "modelId",
            label: "Model",
            children: (
              <select id={id("modelId")} className={input} value={line.modelId} onChange={(e) => onField("modelId", e.target.value)}>
                {MODELS.filter((m) => m.provider === provider).map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
              </select>
            ),
          })}
        </div>
        {Field({
          name: "requestsPerMonth",
          label: "Requests per month",
          children: (
            <input
              id={id("requestsPerMonth")}
              type="number"
              inputMode="numeric"
              min={1}
              className={input}
              value={line.requestsPerMonth || ""}
              onChange={(e) => onField("requestsPerMonth", num(e.target.value))}
              aria-invalid={!!errors.requestsPerMonth}
              aria-describedby={describedBy("requestsPerMonth")}
            />
          ),
        })}
        <div className="grid grid-cols-2 gap-3">
          {Field({
            name: "inputTokens",
            label: "Input tokens",
            hint: "per request",
            children: (
              <input
                id={id("inputTokens")}
                type="number"
                inputMode="numeric"
                min={1}
                className={input}
                value={line.inputTokens || ""}
                onChange={(e) => onField("inputTokens", num(e.target.value))}
                aria-invalid={!!errors.inputTokens}
                aria-describedby={describedBy("inputTokens") ?? id("inputTokens-hint")}
              />
            ),
          })}
          {Field({
            name: "outputTokens",
            label: "Output tokens",
            hint: "per request",
            children: (
              <input
                id={id("outputTokens")}
                type="number"
                inputMode="numeric"
                min={1}
                className={input}
                value={line.outputTokens || ""}
                onChange={(e) => onField("outputTokens", num(e.target.value))}
                aria-invalid={!!errors.outputTokens}
                aria-describedby={describedBy("outputTokens") ?? id("outputTokens-hint")}
              />
            ),
          })}
        </div>
        {Field({
          name: "taskType",
          label: "Task type",
          children: (
            <select id={id("taskType")} className={input} value={line.taskType} onChange={(e) => onField("taskType", e.target.value)}>
              {TASK_TYPES.map((t) => (
                <option key={t} value={t}>
                  {TASK_LABELS[t]}
                </option>
              ))}
            </select>
          ),
        })}
        {Field({
          name: "quality",
          label: "Quality bar",
          children: (
            <select id={id("quality")} className={input} value={line.quality} onChange={(e) => onField("quality", e.target.value)}>
              {QUALITY_LEVELS.map((q) => (
                <option key={q} value={q}>
                  {QUALITY_LABELS[q]}
                </option>
              ))}
            </select>
          ),
        })}
        {Field({
          name: "cachedPrefixShare",
          label: `Repeated prompt prefix: ${Math.round(line.cachedPrefixShare * 100)}%`,
          hint: "System prompt or shared context sent with every request",
          children: (
            <input
              id={id("cachedPrefixShare")}
              type="range"
              min={0}
              max={100}
              step={5}
              value={Math.round(line.cachedPrefixShare * 100)}
              onChange={(e) => onField("cachedPrefixShare", Number(e.target.value) / 100)}
              aria-describedby={id("cachedPrefixShare-hint")}
              className="accent-emerald-700"
            />
          ),
        })}
        {Field({
          name: "batchableShare",
          label: `Can wait up to 24h: ${Math.round(line.batchableShare * 100)}%`,
          hint: "Requests nobody is waiting on (reports, nightly jobs)",
          children: (
            <input
              id={id("batchableShare")}
              type="range"
              min={0}
              max={100}
              step={5}
              value={Math.round(line.batchableShare * 100)}
              onChange={(e) => onField("batchableShare", Number(e.target.value) / 100)}
              aria-describedby={id("batchableShare-hint")}
              className="accent-emerald-700"
            />
          ),
        })}
      </div>
      <div className="mt-4 flex gap-4 text-sm">
        {canDuplicate && (
          <button type="button" onClick={onDuplicate} className="font-medium text-zinc-700 underline underline-offset-4 hover:text-zinc-900">
            Duplicate
          </button>
        )}
        {canRemove && (
          <button type="button" onClick={onRemove} className="font-medium text-red-700 underline underline-offset-4 hover:text-red-900">
            Remove
          </button>
        )}
      </div>
    </fieldset>
  );
}

function friendly(field: string, message: string): string {
  switch (field) {
    case "label":
      return "Give this use case a name (up to 80 characters).";
    case "requestsPerMonth":
      return "Enter a whole number from 1 to 1,000,000,000.";
    case "inputTokens":
      return "Enter a whole number from 1 to 2,000,000.";
    case "outputTokens":
      return "Enter a whole number from 1 to 200,000.";
    default:
      return message;
  }
}
