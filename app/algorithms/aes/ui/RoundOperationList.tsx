import {
  missingOperationLabel,
  operationNameFor,
  type AesDirection,
} from "../copy";
import "./aes.css";

export interface RoundOperationListProps {
  direction: AesDirection;
  // The round shown, 0 to nr.
  round: number;
  // The number of rounds for the key size: 10, 12 or 14.
  nr: number;
  // The base id of the operation the current step is on, for example "sub" or "ark". It is marked
  // with a heavier outline and aria-current. Optional.
  current?: string;
}

// The operations of one round, in the order they run in this direction. Encrypt round nr and decrypt
// round 0 have no MixColumns, so a dashed box stands in its place. The box is not an operation, so
// the list counts three items there, not four.
export function RoundOperationList({
  direction,
  round,
  nr,
  current,
}: RoundOperationListProps) {
  const { ids, missing } = operationsOf(direction, round, nr);
  return (
    <ol className="round-ops" aria-label={`Operations of round ${round}`}>
      {ids.map((id, position) => {
        const isCurrent = current === id;
        return (
          <li
            key={`${position}-${id}`}
            className={
              isCurrent
                ? "round-ops__item round-ops__item--current"
                : "round-ops__item"
            }
            aria-current={isCurrent ? "step" : undefined}
          >
            {operationNameFor(direction, id)}
          </li>
        );
      })}
      {missing ? (
        <li className="round-ops__missing">
          {missingOperationLabel(direction, round)}
        </li>
      ) : null}
    </ol>
  );
}

// The base ids of a round's operations, and whether the round is missing its MixColumns.
function operationsOf(
  direction: AesDirection,
  round: number,
  nr: number,
): { ids: readonly string[]; missing: boolean } {
  if (direction === "encrypt") {
    if (round === 0) {
      return { ids: ["ark0"], missing: false };
    }
    if (round === nr) {
      return { ids: ["sub", "shift", "ark"], missing: true };
    }
    if (round > 0 && round < nr) {
      return { ids: ["sub", "shift", "mix", "ark"], missing: false };
    }
    return { ids: [], missing: false };
  }
  if (round === nr) {
    return { ids: ["ark0"], missing: false };
  }
  if (round === 0) {
    return { ids: ["inv-shift", "inv-sub", "ark"], missing: true };
  }
  if (round > 0 && round < nr) {
    return { ids: ["inv-shift", "inv-sub", "ark", "inv-mix"], missing: false };
  }
  return { ids: [], missing: false };
}
