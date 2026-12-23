import { cellsOf, readCell } from "./adapters";
import type { Trace } from "./types";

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

    // Every from reference names a cell of the previous step. Step 0 has no previous
    // step, so any from reference there is a violation (Pitfall 15).
    step.links.forEach((link, linkIndex) => {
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
        } else if (!cellsOf(before).includes(ref.cell)) {
          violations.push(
            `${label}: ${where} names a cell that is not in pane ${ref.pane} of the previous step`,
          );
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
      for (const cell of cellsOf(pane)) {
        const now = readCell(pane, cell);
        const was =
          before !== undefined && before.kind === pane.kind
            ? readCell(before, cell)
            : undefined;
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

  return violations;
}
