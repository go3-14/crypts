import { cellsOf, readCell } from "./adapters";
import type { CellId, Pane, Step, Trace } from "./types";

// The number of cells of a pane. Every adapter lists the positions 0 to n minus 1, so this is n.
function cellCount(pane: Pane): number {
  return pane.kind === "curve" ? pane.points.length : pane.cells.length;
}

// Whether a cell position names a cell of the pane.
function hasCell(pane: Pane, cell: CellId): boolean {
  return Number.isInteger(cell) && cell >= 0 && cell < cellCount(pane);
}

// Whether a cell is a curve point with a negative coordinate. Field elements are never negative, and
// pointLabel throws for such a point, so the checker reports it (rule 16) and never reads its label.
function isNegativePoint(pane: Pane, cell: CellId): boolean {
  if (pane.kind !== "curve") {
    return false;
  }
  const point = pane.points[cell];
  return (
    point !== undefined &&
    point !== null &&
    point !== "infinity" &&
    (point.x < 0n || point.y < 0n)
  );
}

// A positive whole number, such as a row or column count.
function isPositiveWhole(value: number): boolean {
  return Number.isInteger(value) && value > 0;
}

// The layout of a grid or bits pane: its rows, its columns and how cells map onto them. Other kinds
// have no layout, so they return undefined.
function layoutOf(
  pane: Pane,
): { rows: number; cols: number; order: string } | undefined {
  if (pane.kind === "grid" || pane.kind === "bits") {
    return { rows: pane.rows, cols: pane.cols, order: pane.order };
  }
  return undefined;
}

// The shape of each pane of one step: pane ids are unique, a grid or bits pane has rows times cols
// cells, and a filled count is a whole number from 0 to the number of cells.
function paneShapeViolations(step: Step, label: string, out: string[]): void {
  const ids = new Set<string>();
  for (const pane of step.panes) {
    if (ids.has(pane.id)) {
      out.push(`${label}: pane id "${pane.id}" is used more than once`);
    }
    ids.add(pane.id);

    if (pane.kind === "grid" || pane.kind === "bits") {
      const size = pane.rows * pane.cols;
      if (size !== pane.cells.length) {
        out.push(
          `${label}: pane ${pane.id} is ${pane.rows} by ${pane.cols}, so it needs ${size} cells, but it has ${pane.cells.length}`,
        );
      }
      if (!isPositiveWhole(pane.rows) || !isPositiveWhole(pane.cols)) {
        out.push(
          `${label}: pane ${pane.id} has ${pane.rows} rows and ${pane.cols} columns, which must be positive whole numbers`,
        );
      }
    }
    if (
      (pane.kind === "grid" || pane.kind === "bits") &&
      pane.order !== "row" &&
      pane.order !== "column"
    ) {
      out.push(
        `${label}: pane ${pane.id} has order "${String(pane.order)}", which is not row or column`,
      );
    }
    // A curve point with a negative coordinate (rule 16). The point is reported here, before any
    // rule reads its label, and rules 9 and 10 skip it.
    if (pane.kind === "curve") {
      pane.points.forEach((_, cell) => {
        if (isNegativePoint(pane, cell)) {
          out.push(
            `${label}: curve pane ${pane.id} point ${cell} has a negative coordinate`,
          );
        }
      });
    }
    if (
      (pane.kind === "tape" || pane.kind === "words") &&
      pane.filled !== undefined
    ) {
      const limit = pane.cells.length;
      if (
        !Number.isInteger(pane.filled) ||
        pane.filled < 0 ||
        pane.filled > limit
      ) {
        out.push(
          `${label}: pane ${pane.id} has filled ${pane.filled}, which is not a whole number from 0 to ${limit}`,
        );
      }
    }
  }
}

// The segments, in order. A segment with a length above 0 starts where the previous one ended, so the
// segments with a length cover every step exactly once. A zero-length segment holds no step, so it is
// allowed anywhere, with its start in 0 to the trace length; it is a jump target only (segments.ts).
function segmentViolations(trace: Trace): string[] {
  const out: string[] = [];
  const ids = new Set<string>();
  let cursor = 0;
  trace.segments.forEach((segment, index) => {
    const label = `segment ${index} (${segment.id})`;
    if (ids.has(segment.id)) {
      out.push(`${label}: segment id is used more than once`);
    }
    ids.add(segment.id);

    if (
      !Number.isInteger(segment.start) ||
      !Number.isInteger(segment.length) ||
      segment.length < 0
    ) {
      out.push(
        `${label}: start and length must be whole numbers, and length must not be negative`,
      );
      return;
    }
    if (segment.length === 0) {
      if (segment.start < 0 || segment.start > trace.length) {
        out.push(
          `${label}: zero-length start ${segment.start} is outside 0 to ${trace.length}`,
        );
      }
      return;
    }
    if (segment.start !== cursor) {
      out.push(`${label}: starts at ${segment.start}, expected ${cursor}`);
    }
    cursor = segment.start + segment.length;
  });
  if (cursor !== trace.length) {
    out.push(
      `segments cover ${cursor} steps, but the trace has ${trace.length}`,
    );
  }
  return out;
}

// Generic checks that every built trace must pass. Returns one message per violation,
// so an empty list means the trace is well formed. The function is pure.
export function traceViolations(
  trace: Trace,
  lineIds: ReadonlySet<string>,
): string[] {
  const violations: string[] = [];
  const seenIds = new Set<string>();

  for (let index = 0; index < trace.length; index++) {
    const step = trace.at(index);
    const label = `step ${index} (${step.id})`;

    if (seenIds.has(step.id)) {
      violations.push(`${label}: duplicate step id`);
    }
    seenIds.add(step.id);

    const found = trace.find(step.id);
    if (found !== index) {
      violations.push(`${label}: find returns ${found}, not ${index}`);
    }

    if (!lineIds.has(step.line.id)) {
      violations.push(
        `${label}: main line id "${step.line.id}" is not in the listing`,
      );
    }
    for (const id of step.ran) {
      if (!lineIds.has(id)) {
        violations.push(`${label}: ran id "${id}" is not in the listing`);
      }
    }
    if (!step.ran.includes(step.line.id)) {
      violations.push(
        `${label}: main line id "${step.line.id}" is missing from ran`,
      );
    }

    paneShapeViolations(step, label, violations);

    // Every mark names a cell of this step.
    for (const mark of step.marks) {
      const pane = step.panes.find(
        (candidate) => candidate.id === mark.ref.pane,
      );
      if (pane === undefined || !hasCell(pane, mark.ref.cell)) {
        violations.push(
          `${label}: mark ${mark.mark} on ${mark.ref.pane}[${String(mark.ref.cell)}] names no cell of this step`,
        );
      }
    }

    // Every to cell is a cell of this step. A from reference names a cell of the previous
    // step that has a value. Step 0 has no previous step, so any from reference there is a
    // violation (Pitfall 15). A from with an empty list is allowed for an input or a constant.
    // At most one link sets each to cell of a step (rule 12).
    const toCells = new Set<string>();
    step.links.forEach((link, linkIndex) => {
      const target = step.panes.find(
        (candidate) => candidate.id === link.to.pane,
      );
      if (target === undefined || !hasCell(target, link.to.cell)) {
        violations.push(
          `${label}: link ${linkIndex} to ${link.to.pane}[${String(link.to.cell)}] is not a cell of this step`,
        );
      }
      const toKey = `${link.to.pane}[${String(link.to.cell)}]`;
      if (toCells.has(toKey)) {
        violations.push(
          `${label}: ${toKey} is the to cell of more than one link`,
        );
      }
      toCells.add(toKey);
      for (const ref of link.from) {
        const where = `link ${linkIndex} from ${ref.pane}[${String(ref.cell)}]`;
        if (index === 0) {
          violations.push(`${label}: ${where} has no previous step`);
          continue;
        }
        const before = trace
          .at(index - 1)
          .panes.find((candidate) => candidate.id === ref.pane);
        if (before === undefined) {
          violations.push(
            `${label}: ${where} names a pane that is not in the previous step`,
          );
        } else if (!hasCell(before, ref.cell)) {
          violations.push(
            `${label}: ${where} names a cell that is not in pane ${ref.pane} of the previous step`,
          );
        } else if (isNegativePoint(before, ref.cell)) {
          // Rule 16 reports the point, and its label is not read here.
        } else {
          const value = readCell(before, ref.cell);
          if (value === null || value === undefined) {
            violations.push(
              `${label}: ${where} has no value in the previous step`,
            );
          }
        }
      }
    });

    if (index === 0) {
      continue;
    }
    const previous = trace.at(index - 1);
    for (const pane of step.panes) {
      const before = previous.panes.find(
        (candidate) => candidate.id === pane.id,
      );
      // A pane keeps its layout from one step to the next (rule 15).
      const layout = layoutOf(pane);
      const was =
        before !== undefined && before.kind === pane.kind
          ? layoutOf(before)
          : undefined;
      if (
        layout !== undefined &&
        was !== undefined &&
        (layout.rows !== was.rows ||
          layout.cols !== was.cols ||
          layout.order !== was.order)
      ) {
        violations.push(
          `${label}: pane ${pane.id} changes its rows, cols or order from the previous step`,
        );
      }
      const sameKind =
        before !== undefined && before.kind === pane.kind ? before : undefined;
      for (const cell of cellsOf(pane)) {
        // Rule 16 reports a negative point, and its label is not read, so the comparison skips it.
        if (
          isNegativePoint(pane, cell) ||
          (sameKind !== undefined && isNegativePoint(sameKind, cell))
        ) {
          continue;
        }
        const now = readCell(pane, cell);
        const was =
          sameKind !== undefined ? readCell(sameKind, cell) : undefined;
        if (now === was) {
          continue;
        }
        const linked = step.links.some(
          (link) => link.to.pane === pane.id && link.to.cell === cell,
        );
        if (!linked) {
          violations.push(
            `${label}: cell ${pane.id}[${String(cell)}] changed but is not the to cell of a link`,
          );
        }
      }
    }
  }

  violations.push(...segmentViolations(trace));
  return violations;
}
