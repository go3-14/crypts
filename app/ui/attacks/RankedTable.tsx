// Ranked candidate keys with their scores, the gap between the top two, and the check against the
// key the learner used. Only a candidate that matches the key used in encrypt mode takes the
// recovered role; every other candidate stays in the intermediate role.
import { RoleMarker } from "./Markers";
import "./attacks.css";

export type RankedCandidate = {
  rank: number;
  key: string;
  score: number;
  preview: string;
};

// The words the table shows that depend on the algorithm. The caller passes them in.
export type RankedTableCopy = {
  // Heading of the key column.
  keyColumn: string;
  // Label beside the candidate that matches the key the learner used.
  matchedLabel: string;
  // The sentence shown when no candidate matches, given the closest rank, its correct letters and the key length.
  noMatchText: (
    closestRank: number,
    closestCorrect: number,
    keyLength: number,
  ) => string;
};

// "higher" means a larger score is better (log-probability); "lower" means a smaller one is (chi-squared).
export type RankedDirection = "higher" | "lower";

// An optional extra column, such as the restart a substitution candidate came from.
export type RankedSourceColumn = {
  label: string;
  value: (candidate: RankedCandidate) => string;
};

// Marks the practice key's row. Shown only once the learner has revealed it (after a matching check or give up).
export type RankedPracticeKeyRow = {
  rank: number;
  revealed: boolean;
};

type Props = {
  candidates: readonly RankedCandidate[];
  // Rank of the candidate equal to the key used in encrypt mode; null when none or in decrypt mode.
  matchedRank: number | null;
  closestRank: number | null;
  closestCorrect: number | null;
  // The length of the key the learner used, for the "of {m} letters" note.
  keyLength: number;
  // Given, each row gets a "Use this key" button. Not given, the table has no action column.
  onUseKey?: (key: string) => void;
  copy: RankedTableCopy;
  // The explanation of the score. Replaces the default sentence and nothing else.
  scoreNote?: string;
  // Which score is best. Sets the Top row and the sign of the gap line. Default "higher".
  direction?: RankedDirection;
  // How many rows to show. Default 10.
  limit?: number;
  sourceColumn?: RankedSourceColumn;
  practiceKeyRow?: RankedPracticeKeyRow;
  // The rank of the learner's own pick. That row carries the words Your pick and an outline. Default none.
  pickRank?: number | null;
  // The heading of the score column. Default "Score".
  scoreHeading?: string;
  // Decimal places of the score and of the gap. Default 3.
  scoreDecimals?: number;
};

const SHOWN = 10;
const PREVIEW_LETTERS = 32;
const DEFAULT_SCORE_NOTE =
  "Average log-probability of each letter pair in the decrypted text. Higher (closer to 0) reads more like English.";
const PRACTICE_LABEL = "Matches the practice key";
const PICK_LABEL = "Your pick";

// The index of the best row by score, ignoring the row at skip. Ties keep the earlier row. -1 when none.
function bestRowIndex(
  rows: readonly RankedCandidate[],
  direction: RankedDirection,
  skip: number,
): number {
  let best = -1;
  let bestScore = 0;
  for (const [index, row] of rows.entries()) {
    if (index === skip) continue;
    const better =
      best === -1 ||
      (direction === "lower" ? row.score < bestScore : row.score > bestScore);
    if (better) {
      best = index;
      bestScore = row.score;
    }
  }
  return best;
}

export function RankedTable({
  candidates,
  matchedRank,
  closestRank,
  closestCorrect,
  keyLength,
  onUseKey,
  copy,
  scoreNote = DEFAULT_SCORE_NOTE,
  direction = "higher",
  limit = SHOWN,
  sourceColumn,
  practiceKeyRow,
  pickRank = null,
  scoreHeading = "Score",
  scoreDecimals = 3,
}: Props) {
  const rows = candidates.slice(0, limit);
  const topIndex = bestRowIndex(rows, direction, -1);
  const runnerIndex = bestRowIndex(rows, direction, topIndex);
  const topRow = rows[topIndex];
  const runnerRow = rows[runnerIndex];
  // The gap is always the margin in the favourable direction, so it is positive for a clear winner.
  const gap =
    topRow !== undefined && runnerRow !== undefined
      ? (direction === "lower"
          ? runnerRow.score - topRow.score
          : topRow.score - runnerRow.score
        ).toFixed(scoreDecimals)
      : null;

  return (
    <div className="ranked-table-wrap">
      <table className="ranked-table" aria-label="Ranked candidate keys">
        <thead>
          <tr>
            <th scope="col">Rank</th>
            {sourceColumn !== undefined && (
              <th scope="col">{sourceColumn.label}</th>
            )}
            <th scope="col">{copy.keyColumn}</th>
            <th scope="col">{scoreHeading}</th>
            <th scope="col">Preview</th>
            {onUseKey !== undefined && (
              <th scope="col">
                <span className="visually-hidden">Action</span>
              </th>
            )}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => {
            const matched = row.rank === matchedRank;
            const practice =
              practiceKeyRow !== undefined &&
              practiceKeyRow.revealed &&
              practiceKeyRow.rank === row.rank;
            const marked = matched || practice;
            const picked = pickRank !== null && row.rank === pickRank;
            const top = index === topIndex;
            const rowClass =
              [
                marked ? "ranked-table__row--matched" : null,
                picked ? "ranked-table__row--pick" : null,
              ]
                .filter((name) => name !== null)
                .join(" ") || undefined;
            return (
              <tr key={row.rank} className={rowClass}>
                <td
                  data-label="Rank"
                  className={top ? "ranked-table__top" : undefined}
                >
                  {row.rank}
                  {top && (
                    <>
                      {" "}
                      <span className="ranked-table__label ranked-table__label--top">
                        Top
                      </span>
                    </>
                  )}
                </td>
                {sourceColumn !== undefined && (
                  <td data-label={sourceColumn.label}>
                    {sourceColumn.value(row)}
                  </td>
                )}
                <td className="ranked-table__cell--key">
                  <span
                    className={
                      marked
                        ? "ranked-table__key role-recovered-text"
                        : "ranked-table__key role-state-text"
                    }
                  >
                    <span className="mono">
                      <RoleMarker kind={marked ? "star" : "hollow-square"} />{" "}
                      {row.key}
                    </span>
                  </span>
                  {matched && (
                    <div>
                      <span className="ranked-table__label ranked-table__label--matched">
                        <RoleMarker kind="star" />
                        {copy.matchedLabel}
                      </span>
                    </div>
                  )}
                  {practice && (
                    <div>
                      <span className="ranked-table__label ranked-table__label--matched">
                        <RoleMarker kind="star" />
                        {PRACTICE_LABEL}
                      </span>
                    </div>
                  )}
                  {picked && (
                    <div>
                      <span className="ranked-table__label ranked-table__label--pick">
                        {PICK_LABEL}
                      </span>
                    </div>
                  )}
                </td>
                <td data-label={scoreHeading} className="mono">
                  {row.score.toFixed(scoreDecimals)}
                </td>
                <td className="ranked-table__cell--preview">
                  <span className="mono role-state-text ranked-table__preview">
                    {row.preview.slice(0, PREVIEW_LETTERS)}
                  </span>
                </td>
                {onUseKey !== undefined && (
                  <td className="ranked-table__cell--action">
                    <button
                      type="button"
                      className="attack-btn attack-btn--secondary"
                      onClick={() => onUseKey(row.key)}
                    >
                      Use this key
                    </button>
                  </td>
                )}
              </tr>
            );
          })}
        </tbody>
      </table>
      <div className="ranked-table__note">
        {gap !== null && topRow !== undefined && runnerRow !== undefined && (
          <p className="ranked-table__gap">
            Gap between rank {topRow.rank} and rank {runnerRow.rank}: {gap}.
          </p>
        )}
        {matchedRank === null &&
          closestRank !== null &&
          closestCorrect !== null && (
            <p>{copy.noMatchText(closestRank, closestCorrect, keyLength)}</p>
          )}
        <p>{scoreNote}</p>
        <p>
          The ranking uses only the ciphertext. The page compares it with your
          key afterwards.
        </p>
      </div>
    </div>
  );
}
