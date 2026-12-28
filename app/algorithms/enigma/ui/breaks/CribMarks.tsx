// The mark table for crib dragging: every position of the crib as Possible or Ruled out, with the summary, the
// Clear the marks button and the caption. The table is only rendered after Mark every position is pressed.
import { Collapsible } from "@base-ui/react/collapsible";
import type { CribEliminated } from "../../attacks/cribDrag";

export interface CribMarksProps {
  // The number of ciphertext positions the crib can start at (ciphertext length minus crib length, plus one).
  total: number;
  allowed: readonly number[];
  eliminated: readonly CribEliminated[];
  onClear: () => void;
}

export function CribMarks({
  total,
  allowed,
  eliminated,
  onClear,
}: CribMarksProps) {
  const ruledOut = new Map<number, CribEliminated>();
  for (const entry of eliminated) ruledOut.set(entry.position, entry);
  const rows = Array.from({ length: total }, (_, position) => position);

  return (
    <div className="crib-marks">
      <Collapsible.Root open className="crib-marks__root">
        <Collapsible.Panel className="crib-marks__panel" keepMounted>
          <div
            className="crib-marks__scroll"
            role="region"
            tabIndex={0}
            aria-label="Every position of the crib, with its mark"
          >
            <table className="crib-marks__table">
              <thead>
                <tr>
                  <th scope="col">Position</th>
                  <th scope="col">Result</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((position) => {
                  const clash = ruledOut.get(position);
                  return (
                    <tr key={position}>
                      <td className="crib-marks__position">{position + 1}</td>
                      <td>
                        {clash === undefined
                          ? "Possible"
                          : `Ruled out, clash at letter ${position + clash.conflictIndex + 1}`}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Collapsible.Panel>
      </Collapsible.Root>
      <p className="crib-marks__summary">
        {`${allowed.length} of ${total} positions are possible. This narrows the positions. It does not find the key.`}
      </p>
      <button type="button" className="crib-marks__clear" onClick={onClear}>
        Clear the marks
      </button>
      <p className="crib-marks__caption label-muted">
        Each possible position still needs the rotors to be checked. Crib
        dragging does not find the rotors or the plugboard.
      </p>
    </div>
  );
}
