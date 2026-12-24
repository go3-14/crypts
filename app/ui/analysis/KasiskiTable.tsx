/// <reference types="vite/client" />
import { useState } from "react";
import type { Repeat } from "../../analysis/kasiski";
import "./leak.css";

// The table shows this many repeats until the reader asks for all of them.
const FIRST_ROWS = 10;

export type KasiskiTableProps = {
  // Already sorted by the analysis (longest sequence first, then the first distance).
  repeats: readonly Repeat[];
  // Wording. Each default is the Vigenère copy, so the Vigenère page renders unchanged.
  caption?: string;
  emptyHeading?: string;
  emptyBody?: string;
  showAllLabel?: (count: number) => string;
};

// Repeated sequences of three or more letters. Positions are shown counted from 1, so the
// first letter of the text is position 1. The analysis works from index 0.
export function KasiskiTable({
  repeats,
  caption = "Repeated sequences",
  emptyHeading = "No repeats found",
  emptyBody = "Kasiski needs repeated sequences of 3 or more letters. Try a longer text.",
  showAllLabel = (count) => `Show all ${count}`,
}: KasiskiTableProps) {
  const [expanded, setExpanded] = useState(false);

  if (repeats.length === 0) {
    return (
      <div className="leak-empty">
        <h4 className="leak-empty__heading">{emptyHeading}</h4>
        <p className="label-muted">{emptyBody}</p>
      </div>
    );
  }

  const shown = expanded ? repeats : repeats.slice(0, FIRST_ROWS);
  const canExpand = !expanded && repeats.length > FIRST_ROWS;

  return (
    <div className="leak-kasiski">
      <div className="leak-table-wrap">
        <table className="leak-table">
          <caption className="leak-sr-only">{caption}</caption>
          <thead>
            <tr>
              <th scope="col">Repeated sequence</th>
              <th scope="col">Length</th>
              <th scope="col">Positions (from 1)</th>
              <th scope="col">Distances</th>
              <th scope="col">Factors</th>
            </tr>
          </thead>
          <tbody>
            {shown.map((repeat, index) => (
              <tr key={`${index}:${repeat.sequence}`}>
                <td
                  data-label="Repeated sequence"
                  className="mono role-cipher-text"
                >
                  {repeat.sequence}
                </td>
                <td data-label="Length">{repeat.length}</td>
                <td data-label="Positions (from 1)">
                  {repeat.positions.map((p) => p + 1).join(", ")}
                </td>
                <td data-label="Distances">{repeat.distances.join(", ")}</td>
                <td data-label="Factors">
                  {repeat.factors.length > 0 ? (
                    <span className="leak-chip mono">
                      {repeat.factors.join(", ")}
                    </span>
                  ) : (
                    "None"
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {canExpand ? (
        <button
          type="button"
          className="leak-button"
          onClick={() => setExpanded(true)}
        >
          {showAllLabel(repeats.length)}
        </button>
      ) : null}
    </div>
  );
}
