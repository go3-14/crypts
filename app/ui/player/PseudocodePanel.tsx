import { Fragment, type ReactNode } from "react";
import "./player.css";

export interface ListingLine {
  readonly id: string;
  readonly code: string;
  // True when letters such as c are ordinary variables in this line, so they take no role colour.
  readonly plain?: boolean;
}

export interface PseudocodePanelProps {
  listing: readonly ListingLine[];
  // The main line of the current step.
  mainId: string;
  // Every line the current step executes, main line included.
  ranIds: readonly string[];
  // Optional name of an operation, keyed by line id. It is shown beside the line, and the listing
  // text is unchanged. Without it the panel renders as before.
  names?: Readonly<Record<string, string>>;
}

// Text tags shown at the right of a marked line.
const MAIN_TAG = "current";
const RAN_TAG = "ran";

const ROLE_CLASS: Record<string, string> = {
  P: "role-plain-text",
  p: "role-plain-text",
  K: "role-key-text",
  k: "role-key-text",
  C: "role-cipher-text",
  c: "role-cipher-text",
};

// Splits a line into text and the standalone variable letters, which take their role colour.
// Split with a capture group, so the odd entries are the letters.
function renderCode(code: string): ReactNode[] {
  return code.split(/\b([PpKkCc])\b/).map((part, position) => {
    if (position % 2 === 0) {
      return <Fragment key={position}>{part}</Fragment>;
    }
    return (
      <span key={position} className={ROLE_CLASS[part]}>
        {part}
      </span>
    );
  });
}

// The number of leading spaces of a line. A wrapped line hangs at this indent, so the indent is
// read from the listing and kept in a data attribute, not in an inline style.
function leadingSpaces(code: string): number {
  return code.length - code.trimStart().length;
}

// Strong mark on the main line, light mark on every other line the step ran, no mark otherwise.
export function PseudocodePanel({
  listing,
  mainId,
  ranIds,
  names,
}: PseudocodePanelProps) {
  return (
    <ol className="pseudocode" aria-label="Pseudocode">
      {listing.map((line, position) => {
        const isMain = line.id === mainId;
        const isRan = !isMain && ranIds.includes(line.id);
        const classes = ["pseudocode__line"];
        if (isMain) {
          classes.push("pseudocode__line--main");
        } else if (isRan) {
          classes.push("pseudocode__line--ran");
        }
        return (
          <li
            key={line.id}
            className={classes.join(" ")}
            data-line-id={line.id}
            aria-current={isMain ? "step" : undefined}
          >
            <span className="pseudocode__no">{position + 1}</span>
            <span
              className="pseudocode__code"
              data-indent={leadingSpaces(line.code)}
            >
              {line.plain === true ? line.code : renderCode(line.code)}
            </span>
            {names?.[line.id] !== undefined ? (
              <span className="pseudocode__name">{names[line.id]}</span>
            ) : null}
            {isMain ? (
              <span className="pseudocode__tag">{MAIN_TAG}</span>
            ) : null}
            {isRan ? <span className="pseudocode__tag">{RAN_TAG}</span> : null}
          </li>
        );
      })}
    </ol>
  );
}
