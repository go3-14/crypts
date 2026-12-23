// Trial-only curve pane (D-27). This file is the only place the curve pane exists. Nothing in
// app/ imports it, and app/trace/types.ts has no curve kind. The ECC trial uses it to show the
// points computed so far on a toy curve.
//
// The frozen checker (traceViolations) has no adapter for a curve pane, so a trial trace cannot
// go to it as is. projectForChecker turns each curve pane into a tape of point labels, which
// keeps every cell index and every link, and the projection is recorded as a workaround in
// 02-TRIAL-FINDINGS.md. The geometry itself is checked by the ECC trial, not by the checker.
import type { Pane, Role, Step, TapePane } from "../../../app/trace/types";

// A point as [x, y], or null for the point at infinity.
export type CurvePoint = readonly [number, number] | null;

export interface CurvePane {
  kind: "curve";
  id: string;
  label: string;
  role: Role;
  // The points computed so far. Cell i is the i-th point, and a cell past the end has no value.
  points: readonly CurvePoint[];
}

// A step of a trial trace: the frozen Step with the trial-only curve pane allowed in panes.
export interface TrialStep extends Omit<Step, "panes"> {
  panes: readonly (Pane | CurvePane)[];
}

// Label of one point for the checker projection. Infinity is "O".
export function pointLabel(point: CurvePoint): string {
  return point === null ? "O" : `(${point[0]},${point[1]})`;
}

function curveAsTape(pane: CurvePane): TapePane {
  return {
    kind: "tape",
    id: pane.id,
    label: pane.label,
    role: pane.role,
    format: "char",
    cells: pane.points.map(pointLabel),
  };
}

// The step as the frozen checker reads it. Only the curve pane changes, and it becomes a tape
// of point labels with the same cell indices.
export function projectForChecker(step: TrialStep): Step {
  return {
    ...step,
    panes: step.panes.map((pane) =>
      pane.kind === "curve" ? curveAsTape(pane) : pane,
    ),
  };
}
