// The stage 1 ranking table, drawn as a plain table with the ranked-table classes. RankedTable draws a Use this
// key button in every row, and a stage 1 candidate is not a key the learner can use, so it is not reused here.
import type { EnigmaSearchCandidate } from "../../attacks/stageSearch";
import { previewOf } from "./stagedView";

export const STAGE_ONE_SHOWN = 10;

export interface StageOneTableProps {
  // The ciphertext letters the search read.
  letters: string;
  // The stage 1 candidates in rank order. Only the first STAGE_ONE_SHOWN rows are drawn.
  candidates: readonly EnigmaSearchCandidate[];
}

export function StageOneTable({ letters, candidates }: StageOneTableProps) {
  const rows = candidates.slice(0, STAGE_ONE_SHOWN);
  return (
    <div className="ranked-table-wrap">
      <table
        className="ranked-table staged__table"
        aria-label="Stage 1 ranking"
      >
        <thead>
          <tr>
            <th scope="col">Rank</th>
            <th scope="col">Rotors</th>
            <th scope="col">Window</th>
            <th scope="col">Score</th>
            <th scope="col">Preview without plugboard</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.rank}>
              <td data-label="Rank">{row.rank}</td>
              <td data-label="Rotors" className="mono">
                {row.order}
              </td>
              <td data-label="Window" className="mono">
                {row.window}
              </td>
              <td data-label="Score" className="mono">
                {row.stageOneScore.toFixed(3)}
              </td>
              <td
                data-label="Preview without plugboard"
                className="ranked-table__cell--preview"
              >
                <span className="mono ranked-table__preview">
                  {previewOf(letters, row.order, row.window, [])}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
