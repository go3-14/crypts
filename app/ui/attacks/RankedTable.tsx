// Ranked candidate keys with their scores, the gap between the first two, and the check against the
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

type Props = {
  candidates: readonly RankedCandidate[];
  // Rank of the candidate equal to the key used in encrypt mode; null when none or in decrypt mode.
  matchedRank: number | null;
  closestRank: number | null;
  closestCorrect: number | null;
  // The length of the key the learner used, for the "of {m} letters" note.
  keyLength: number;
  onUseKey: (key: string) => void;
  copy: RankedTableCopy;
};

const SHOWN = 10;
const PREVIEW_LETTERS = 32;

export function RankedTable({
  candidates,
  matchedRank,
  closestRank,
  closestCorrect,
  keyLength,
  onUseKey,
  copy,
}: Props) {
  const rows = candidates.slice(0, SHOWN);
  const first = rows[0];
  const second = rows[1];
  const gap =
    first !== undefined && second !== undefined
      ? (first.score - second.score).toFixed(3)
      : null;

  return (
    <div className="ranked-table-wrap">
      <table className="ranked-table" aria-label="Ranked candidate keys">
        <thead>
          <tr>
            <th scope="col">Rank</th>
            <th scope="col">{copy.keyColumn}</th>
            <th scope="col">Score</th>
            <th scope="col">Preview</th>
            <th scope="col">
              <span className="visually-hidden">Action</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const matched = row.rank === matchedRank;
            const top = row.rank === 1;
            return (
              <tr
                key={row.rank}
                className={matched ? "ranked-table__row--matched" : undefined}
              >
                <td className={top ? "ranked-table__top" : undefined}>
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
                <td>
                  <span
                    className={
                      matched
                        ? "ranked-table__key role-recovered-text"
                        : "ranked-table__key role-state-text"
                    }
                  >
                    <span className="mono">
                      <RoleMarker kind={matched ? "star" : "hollow-square"} />{" "}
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
                </td>
                <td className="mono">{row.score.toFixed(3)}</td>
                <td>
                  <span className="mono role-state-text ranked-table__preview">
                    {row.preview.slice(0, PREVIEW_LETTERS)}
                  </span>
                </td>
                <td>
                  <button
                    type="button"
                    className="attack-btn attack-btn--secondary"
                    onClick={() => onUseKey(row.key)}
                  >
                    Use this key
                  </button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <div className="ranked-table__note">
        {gap !== null && (
          <p className="ranked-table__gap">
            Gap between rank 1 and rank 2: {gap}.
          </p>
        )}
        {matchedRank === null &&
          closestRank !== null &&
          closestCorrect !== null && (
            <p>{copy.noMatchText(closestRank, closestCorrect, keyLength)}</p>
          )}
        <p>
          Average log-probability of each letter pair in the decrypted text.
          Higher (closer to 0) reads more like English.
        </p>
        <p>
          The ranking uses only the ciphertext. The page compares it with your
          key afterwards.
        </p>
      </div>
    </div>
  );
}
