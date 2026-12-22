"use client";

import { use, useMemo, useState } from "react";
import { browser } from "react-dom";
import { analyseWorkload } from "@/lib/engine";
import type { IntakeLine } from "@/lib/intake";
import { freshLine, loadLines, newId, saveLines, toWorkloadLine, type FormLine } from "@/lib/storage";
import { WorkloadSchema } from "@/lib/workload";
import IntakeBox from "./IntakeBox";
import Results from "./Results";
import WorkloadForm from "./WorkloadForm";

export default function Calculator() {
  // The form is restored from localStorage, which only exists in the browser.
  use(browser("The workload form is restored from localStorage."));
  const [lines, setLinesState] = useState<FormLine[]>(() => loadLines());
  const [notice, setNotice] = useState<string | null>(null);

  function setLines(next: FormLine[]) {
    setLinesState(next);
    saveLines(next);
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
    () => WorkloadSchema.safeParse({ lines: lines.map(toWorkloadLine) }),
    [lines],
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
      </section>

      {report ? (
        <Results report={report} />
      ) : (
        <p className="rounded-lg border border-zinc-200 bg-zinc-50 px-4 py-3 text-sm text-zinc-700">
          Fix the highlighted fields to see your savings.
        </p>
      )}
    </div>
  );
}
