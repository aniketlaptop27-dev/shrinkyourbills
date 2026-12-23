"use client";

import { use, useMemo, useState } from "react";
import { browser } from "react-dom";
import { analyseWorkload } from "@/lib/engine";
import type { IntakeLine } from "@/lib/intake";
import {
  freshLine,
  loadActiveUsers,
  loadLines,
  newId,
  saveActiveUsers,
  saveLines,
  toWorkloadLine,
  type FormLine,
} from "@/lib/storage";
import { WorkloadSchema } from "@/lib/workload";
import IntakeBox from "./IntakeBox";
import LeadForm from "./LeadForm";
import Results from "./Results";
import ShareButton from "./ShareButton";
import WorkloadForm from "./WorkloadForm";

export default function Calculator() {
  // The form is restored from localStorage, which only exists in the browser.
  use(browser("The workload form is restored from localStorage."));
  const [lines, setLinesState] = useState<FormLine[]>(() => loadLines());
  const [activeUsers, setActiveUsersState] = useState<number | undefined>(() => loadActiveUsers());
  const [notice, setNotice] = useState<string | null>(null);

  function setLines(next: FormLine[]) {
    setLinesState(next);
    saveLines(next);
  }

  function setActiveUsers(n: number | undefined) {
    setActiveUsersState(n);
    saveActiveUsers(n);
  }

  function applyIntake(intakeLines: IntakeLine[], notes?: string) {
    setLines(intakeLines.map((l) => ({ ...l, id: newId() })));
    setNotice(
      `Filled ${intakeLines.length} line${intakeLines.length === 1 ? "" : "s"} from your description. ` +
        "Fields marked \u201cAI guess\u201d were not in your text, so please check them." +
        (notes ? ` Note: ${notes}` : ""),
    );
  }

  const parsed = useMemo(
    () => WorkloadSchema.safeParse({ lines: lines.map(toWorkloadLine), activeUsers }),
    [lines, activeUsers],
  );
  const report = useMemo(() => (parsed.success ? analyseWorkload(parsed.data) : null), [parsed]);

  return (
    <div className="flex flex-col gap-10">
      <IntakeBox onFilled={applyIntake} />

      <section aria-labelledby="form-heading" className="flex flex-col gap-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 id="form-heading" className="text-2xl font-semibold tracking-tight">
            Your workload
          </h2>
          <button
            type="button"
            onClick={() => {
              setLines([freshLine()]);
              setActiveUsers(undefined);
              setNotice(null);
            }}
            className="text-sm font-medium text-zinc-600 underline underline-offset-4 hover:text-zinc-900"
          >
            Start over
          </button>
        </div>
        {notice && (
          <p role="status" className="rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900">
            {notice}
          </p>
        )}
        <WorkloadForm lines={lines} onChange={setLines} />
        <div className="flex flex-col gap-1 sm:max-w-xs">
          <label htmlFor="active-users" className="text-sm font-medium text-zinc-800">
            Active users per month <span className="font-normal text-zinc-600">(optional)</span>
          </label>
          <input
            id="active-users"
            type="number"
            inputMode="numeric"
            min={1}
            value={activeUsers ?? ""}
            onChange={(e) => {
              const n = Number(e.target.value);
              setActiveUsers(e.target.value === "" || !Number.isInteger(n) || n < 1 ? undefined : Math.min(n, 1_000_000_000));
            }}
            aria-describedby="active-users-hint"
            className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-base text-zinc-900 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/30"
          />
          <p id="active-users-hint" className="text-xs text-zinc-600">
            Shows your cost per user, now and after the changes.
          </p>
        </div>
      </section>

      {report && parsed.success ? (
        <>
          <Results report={report} />
          <section aria-labelledby="next-heading" className="flex flex-col gap-4 rounded-2xl border border-zinc-200 p-4 sm:p-6">
            <h2 id="next-heading" className="text-lg font-semibold">
              Keep this report
            </h2>
            <LeadForm workload={parsed.data} priceAlert={report.verdict === "efficient"} />
            <ShareButton workload={parsed.data} />
          </section>
        </>
      ) : (
        <p className="rounded-lg border border-zinc-200 bg-zinc-50 px-4 py-3 text-sm text-zinc-700">
          Fix the highlighted fields to see your savings.
        </p>
      )}
    </div>
  );
}
