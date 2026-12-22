import type { Segment, Step, Trace } from "./types";

export * from "./types";
export * from "./adapters";
export * from "./invariants";

// Array-backed trace. Ids map to their first position, so find() is constant time.
export function arrayTrace(
  steps: readonly Step[],
  segments: readonly Segment[],
): Trace {
  const positions = new Map<string, number>();
  steps.forEach((step, index) => {
    if (!positions.has(step.id)) {
      positions.set(step.id, index);
    }
  });

  return {
    length: steps.length,
    segments,
    at(index: number): Step {
      const step = steps[index];
      if (!Number.isInteger(index) || step === undefined) {
        throw new RangeError(
          `step index ${index} is outside 0 to ${steps.length - 1}`,
        );
      }
      return step;
    },
    find(stepId: string): number {
      return positions.get(stepId) ?? -1;
    },
  };
}
