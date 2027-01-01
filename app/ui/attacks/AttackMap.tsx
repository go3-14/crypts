// The attack map table. Every page shows the same eight columns. Cause and feasibility are separate
// columns. On phone widths the CSS turns each row into a stacked block: the name as a heading line,
// then each other field as a label and value pair (the data-label attribute supplies the label).
import { Fragment, type ReactNode } from "react";
import { Link } from "react-router";
import type {
  AttackCause,
  AttackMapRow,
  DemoKind,
  Feasibility,
} from "../../attacks/types";
import "./attacks.css";

const COLUMNS = [
  "Attack",
  "Attacker needs",
  "Exploits",
  "Result",
  "Complexity",
  "Cause",
  "Feasibility",
  "Demo",
] as const;

const CAUSE_WORD: Record<AttackCause, string> = {
  algorithm: "Algorithm",
  parameters: "Parameters",
  misuse: "Misuse",
  implementation: "Implementation",
  "none-known": "None known",
};

const FEASIBILITY_WORD: Record<Feasibility, string> = {
  practical: "Practical",
  "toy-only": "Toy parameters only",
  "misuse-only": "Misuse only",
  "none-known": "No practical attack known",
};

// The demo word, shown when a row has no demo note of its own.
const DEMO_WORD: Record<DemoKind, string> = {
  "live-above": "Live, above",
  "live-below": "Live, below",
  "live-below-limited": "Live, below, limited",
  "text-only": "Text only",
  "simulated-below": "Simulated, below",
};

// The demo note, or the demo word when the note is empty.
export function demoText(row: AttackMapRow): string {
  return row.demoNote === "" ? DEMO_WORD[row.demo] : row.demoNote;
}

// One inline run of text and superscript parts, so a phone grid cell keeps a power or index on the same line.
function renderParts(parts: readonly (string | { sup: string })[]) {
  return (
    <span>
      {parts.map((part, index) =>
        typeof part === "string" ? (
          <Fragment key={index}>{part}</Fragment>
        ) : (
          <sup key={index}>{part.sup}</sup>
        ),
      )}
    </span>
  );
}

// The demo kinds that run a live demo on the page. Their rows get a demo anchor (UI spec, Anchors).
const LIVE_DEMOS: readonly DemoKind[] = [
  "live-above",
  "live-below",
  "live-below-limited",
];

// The public anchor of a row: attack-<rowId>, on the row's table row (phone: its stacked block).
export function attackAnchor(rowId: string): string {
  return `attack-${rowId}`;
}

// The public anchor of a live demo: demo-<rowId>. Pages wrap the demo in an element with this id.
export function demoAnchor(rowId: string): string {
  return `demo-${rowId}`;
}

// Wraps a live demo in one static block per demo anchor, for the rows given. Each block only carries an
// id and replaces its child one for one, so the page's flex gap and layout do not change. The blocks are in
// the pre-rendered page before any run.
export function DemoAnchor({
  rowIds,
  children,
}: {
  rowIds: readonly string[];
  children: ReactNode;
}) {
  return rowIds.reduceRight<ReactNode>(
    (inner, rowId) => <div id={demoAnchor(rowId)}>{inner}</div>,
    children,
  );
}

// The anchor the attack index links to for a row (C22): the demo anchor for a live demo, otherwise the row.
export function indexAnchor(row: AttackMapRow): string {
  return LIVE_DEMOS.includes(row.demo)
    ? demoAnchor(row.id)
    : attackAnchor(row.id);
}

// Every anchor a page's hash reader may scroll to for these rows: each row's attack anchor, then the
// demo anchor of each live row. Text-only and simulated rows have no demo anchor.
export function attackMapAnchorIds(rows: readonly AttackMapRow[]): string[] {
  const ids: string[] = [];
  for (const row of rows) {
    ids.push(attackAnchor(row.id));
    if (LIVE_DEMOS.includes(row.demo)) ids.push(demoAnchor(row.id));
  }
  return ids;
}

// The cause word, then its note in brackets when there is one.
export function causeText(row: AttackMapRow): string {
  const word = CAUSE_WORD[row.cause];
  return row.causeNote === "" ? word : `${word} (${row.causeNote})`;
}

// The feasibility word, then its note. A note that already says the word is shown alone, so the
// cell does not repeat itself.
export function feasibilityText(row: AttackMapRow): string {
  const word = FEASIBILITY_WORD[row.feasibility];
  if (row.feasibilityNote === "") return word;
  if (row.feasibilityNote.toLowerCase().includes(word.toLowerCase())) {
    return row.feasibilityNote;
  }
  return `${word}: ${row.feasibilityNote}`;
}

const DEFAULT_LEGEND =
  "Demo legend: Live means the page runs it on the current input. Text only means the page explains the attack and links to its planned page.";

export function AttackMap({
  rows,
  // What Live and Text only mean, for a page whose demos do not use the learner's input.
  legend = DEFAULT_LEGEND,
}: {
  rows: readonly AttackMapRow[];
  legend?: string;
}) {
  return (
    <div className="attack-map">
      <p className="attack-map__intro">
        Each attack lists what it needs, what it exploits, the result, and its
        complexity. Cause and feasibility are separate.
      </p>
      <div className="attack-map__scroll">
        <table className="attack-map__table" aria-label="Attack map">
          <thead>
            <tr>
              {COLUMNS.map((column) => (
                <th key={column} scope="col">
                  {column}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id} id={attackAnchor(row.id)}>
                <th scope="row" className="attack-map__name">
                  {row.name}
                </th>
                <td data-label="Attacker needs">{row.needs}</td>
                <td data-label="Exploits">
                  {row.exploitsParts === undefined
                    ? row.exploits
                    : renderParts(row.exploitsParts)}
                </td>
                <td data-label="Result">{row.result}</td>
                <td data-label="Complexity">
                  {row.complexityParts === undefined
                    ? row.complexity
                    : renderParts(row.complexityParts)}
                </td>
                <td data-label="Cause">{causeText(row)}</td>
                <td data-label="Feasibility">{feasibilityText(row)}</td>
                <td data-label="Demo">
                  {demoText(row)}
                  {row.demoLink !== undefined ? (
                    <>
                      {" "}
                      <Link to={row.demoLink.to}>{row.demoLink.label}</Link>
                    </>
                  ) : null}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="attack-map__legend">{legend}</p>
    </div>
  );
}
