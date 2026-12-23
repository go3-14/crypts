import type { Trace } from "../trace/types";

// Where a shared step id lands in the trace the page builds from the link.
// exact is false when the id names no step of this version. The index then points
// at the start of the operation the id belonged to, or at step 0 when that cannot
// be found either (UI spec, Bad or old link opened).
export interface StepLookup {
  index: number;
  id: string;
  exact: boolean;
}

// A byte or column suffix (/b5, /c2) is the step's operation, so the operation is
// what the lookup falls back to. Every other id is its own operation.
export function operationOfStepId(stepId: string): string {
  return stepId.replace(/\/[bc]\d+$/, "");
}

export function resolveStep(trace: Trace, stepId: string): StepLookup {
  const exact = trace.find(stepId);
  if (exact >= 0) {
    return { index: exact, id: stepId, exact: true };
  }

  const operation = operationOfStepId(stepId);
  const prefix = `${operation}/`;
  for (let index = 0; index < trace.length; index++) {
    const id = trace.at(index).id;
    if (id === operation || id.startsWith(prefix)) {
      return { index, id, exact: false };
    }
  }

  const first = trace.length > 0 ? trace.at(0).id : "";
  return { index: 0, id: first, exact: false };
}
