import type { ReactNode } from "react";
import { Collapsible } from "@base-ui/react/collapsible";
import { invSubByte, shiftSourceIndex, subByte } from "../../../engine/aes";
import { BLOCK_BYTES } from "../../../engine/format";
import {
  ROLE_MARKER,
  type CellNote,
  type StateGridCell,
} from "../../../ui/views/StateGrid";
import {
  PICTURE,
  baseOperationId,
  explanationFor,
  hexByte,
  mixColumnLine,
  operationNameFor,
  sboxExample,
  shiftSourceLine,
  type AesDirection,
} from "../copy";
import { mixMatrix, mixRowTerms } from "../formula";
import {
  AfterGrid,
  BeforeAfterPair,
  type PairSide,
  type PictureSelection,
} from "./BeforeAfterPair";
import type { AfterGridControl } from "./byteSelection";
import { columnOf, rowOf } from "./example";
import { SboxTable } from "./SboxTable";
import "./aes.css";

export type PictureMode = "operation" | "byte";

export interface OperationPictureProps {
  // The listing id of the step, for example sub, sub-last or inv-shift. A -last suffix is allowed.
  op: string;
  direction: AesDirection;
  // The 16 bytes before the operation, and after it. Empty arrays show the picture with no values.
  before: readonly (number | null | undefined)[];
  after: readonly (number | null | undefined)[];
  // The After bytes not produced yet (byte mode, from pendingCells). They show a middle dot.
  pending?: readonly number[];
  // The bytes this step writes. The After grid marks them as changed (the step's write marks).
  changed?: readonly number[];
  // The Before bytes the learner's byte came from, one step back, and the pinned After byte.
  couldAffect?: readonly number[];
  pinned?: number | null;
  // The After grid's pointer, focus and key control. Absent, the After grid is read-only.
  afterControl?: AfterGridControl;
  // The example byte, 0 to 15. It is the learner's selected byte when there is one, otherwise the step's
  // byte in byte mode, or byte 0. The picture explains this byte, and MixColumns explains its column and row.
  byteIndex?: number;
  // The status line and detail for the selected byte. It sits directly under the grids.
  belowGrids?: ReactNode;
  mode?: PictureMode;
  // The round of the step, named in the grids. Optional.
  round?: number;
  // Accepted so the page can pass the rounds. The picture does not need it.
  nr?: number;
  // The number of filler bytes at the end of the input block (D-08). Only the Start picture shows them, as
  // the input bytes and the state they load. From the first operation on the bytes are no longer filler.
  filler?: number;
}

// The index when it is a whole number in range, otherwise 0. A picture never throws on a bad index.
function indexOr0(value: number | undefined, limit: number): number {
  return value !== undefined &&
    Number.isInteger(value) &&
    value >= 0 &&
    value < limit
    ? value
    : 0;
}

// A byte as hex, or an empty string when the state holds no value at that index.
function hexOrBlank(value: number | null | undefined): string {
  return typeof value === "number" ? hexByte(value) : "";
}

// The picture for one operation. Every picture reads in the same order: the Before state, what
// happens, and the After state. Detail for the operation sits under that stage. An operation with no
// picture here (AddRoundKey, which AddRoundKeyGrids draws) returns null, so the listing text alone is shown.
export function OperationPicture(props: OperationPictureProps) {
  const base = baseOperationId(props.op);
  const direction = props.direction;
  const mode = props.mode ?? "operation";
  const byteIndex = indexOr0(props.byteIndex, 16);
  const inverse = base.startsWith("inv-");
  const name = operationNameFor(direction, base);
  const happens = happensFor(direction, base);
  const after = withPending(props.after, props.pending ?? []);
  const sel: PictureSelection = {
    couldAffect: props.couldAffect ?? [],
    pinned: props.pinned ?? null,
    changed: props.changed ?? [],
    afterControl: props.afterControl,
  };

  let body: ReactNode;
  switch (base) {
    case "load":
      body = (
        <StartPicture
          before={props.before}
          after={after}
          sel={sel}
          happens={happens}
          round={props.round}
          byteIndex={byteIndex}
          filler={props.filler ?? 0}
          belowGrids={props.belowGrids}
        />
      );
      break;
    case "sub":
    case "inv-sub":
      body = (
        <SubPicture
          inverse={inverse}
          before={props.before}
          after={after}
          sel={sel}
          byteIndex={byteIndex}
          happens={happens}
          name={name}
          round={props.round}
          belowGrids={props.belowGrids}
        />
      );
      break;
    case "shift":
    case "inv-shift":
      body = (
        <ShiftPicture
          inverse={inverse}
          before={props.before}
          after={after}
          sel={sel}
          mode={mode}
          byteIndex={byteIndex}
          happens={happens}
          name={name}
          round={props.round}
          belowGrids={props.belowGrids}
        />
      );
      break;
    case "mix":
    case "inv-mix":
      body = (
        <MixPicture
          inverse={inverse}
          before={props.before}
          after={after}
          sel={sel}
          byteIndex={byteIndex}
          happens={happens}
          name={name}
          round={props.round}
          belowGrids={props.belowGrids}
        />
      );
      break;
    default:
      return null;
  }

  return (
    <section className="op-picture" aria-label={`${name} picture`}>
      <p className="op-picture__title">{name}</p>
      {body}
    </section>
  );
}

// The After bytes with the pending ones blanked, so a pending byte shows a middle dot in every picture.
function withPending(
  values: readonly (number | null | undefined)[],
  pending: readonly number[],
): (number | null | undefined)[] {
  return values.map((value, index) => (pending.includes(index) ? null : value));
}

// What happens in the operation, in one sentence. The shift sentence names the amounts. Start uses the
// load sentence, and the others use the explanation copy for their direction.
function happensFor(direction: AesDirection, base: string): string {
  if (base === "shift" || base === "inv-shift") {
    return direction === "encrypt"
      ? PICTURE.shiftEncrypt
      : PICTURE.shiftDecrypt;
  }
  return explanationFor(direction, base, 0, 0)?.happens ?? "";
}

// How one input cell of the Start picture is drawn: a bold, outlined cell for the example column.
interface CellSpec {
  readonly role?: "mark";
}

const NO_CELL: CellSpec = {};

// One input byte of the Start picture: the index in small text and the value in mono.
function InputCell(props: {
  index: number;
  value: number | null | undefined;
  spec: CellSpec;
  could: boolean;
  filler: boolean;
}) {
  const { index, value, spec, could, filler } = props;
  const classes = ["op-cell"];
  if (spec.role !== undefined) {
    classes.push(`op-cell--${spec.role}`);
  }
  if (could) {
    classes.push("op-cell--could");
  }
  if (filler) {
    classes.push("op-cell--filler");
  }
  return (
    <span
      className={classes.join(" ")}
      data-grid="input"
      data-index={index}
      data-role={spec.role ?? ""}
      data-could-affect={could ? "true" : "false"}
    >
      <span className="op-cell__index">{index}</span>
      <span className="op-cell__value mono">{hexOrBlank(value)}</span>
      {filler ? <span className="op-cell__filler-word">filler</span> : null}
    </span>
  );
}

// Start: the 16 input bytes in order, with column 0 marked, then the state they fill. The input is a
// list in order, not a grid, so this picture keeps its own stage.
function StartPicture(props: {
  sel: PictureSelection;
  before: readonly (number | null | undefined)[];
  after: readonly (number | null | undefined)[];
  happens: string;
  round?: number;
  byteIndex: number;
  filler: number;
  belowGrids?: ReactNode;
}) {
  // The filler bytes are the last bytes of the block, so byte index 16 - filler and up are filler.
  const firstFiller = BLOCK_BYTES - props.filler;
  const isFiller = (index: number) => index >= firstFiller;
  // The example column is the column of the example byte, so it follows the learner's selection.
  const exampleColumn = columnOf(props.byteIndex);
  const mark = (index: number): CellSpec =>
    columnOf(index) === exampleColumn ? { role: "mark" } : NO_CELL;
  const afterCells: StateGridCell[] = Array.from(
    { length: 16 },
    (_, index) => ({
      value: props.after[index] ?? null,
      changed: props.sel.changed.includes(index),
      filler: isFiller(index),
      marked: columnOf(index) === exampleColumn,
    }),
  );
  const roundText = props.round === undefined ? "" : `, round ${props.round}`;
  return (
    <div className="op-picture__body">
      <div className="op-stage">
        <div className="op-stage__panel" data-part="before">
          <p className="op-stage__name">Input bytes, in order</p>
          <ol className="op-input" aria-label="Input bytes in order">
            {Array.from({ length: 16 }, (_, index) => (
              <li key={index} className="op-input__item">
                <InputCell
                  index={index}
                  value={props.before[index]}
                  spec={mark(index)}
                  could={props.sel.couldAffect.includes(index)}
                  filler={isFiller(index)}
                />
              </li>
            ))}
          </ol>
          <p className="op-picture__note">{PICTURE.start}</p>
        </div>
        <p className="op-stage__arrow" aria-hidden="true">
          {"\u2192"}
        </p>
        <p className="op-stage__happens">{props.happens}</p>
        <section
          className="ba-pair__side ba-pair__side--after"
          data-part="after"
        >
          <div className="ba-pair__head">
            <span className="ba-pair__marker" aria-hidden="true">
              {ROLE_MARKER.state}
            </span>
            <p className="op-stage__name">State after Start</p>
          </div>
          <AfterGrid
            label={`State after Start${roundText}, 4 by 4. Column 0 is the first four bytes.`}
            cells={afterCells}
            role="state"
            byteOutline={null}
            pinned={props.sel.pinned}
            control={props.sel.afterControl}
          />
          <p className="op-picture__note">
            {PICTURE.startExample(exampleColumn)}
          </p>
        </section>
      </div>
      {props.belowGrids}
    </div>
  );
}

// SubBytes and InvSubBytes: the Before and After grids, with the example byte marked "input" and
// "result". Under them the example byte is a lookup: its input is split into a row digit and a column
// digit, the S-box row is shown with its column headers, the cell is marked, and the result follows.
// The full table sits in a closed Collapsible, with the same row and column marked.
function SubPicture(props: {
  inverse: boolean;
  sel: PictureSelection;
  before: readonly (number | null | undefined)[];
  after: readonly (number | null | undefined)[];
  byteIndex: number;
  belowGrids?: ReactNode;
  happens: string;
  name: string;
  round?: number;
}) {
  const { inverse, before, after, byteIndex } = props;
  const input = before[byteIndex];
  const output = after[byteIndex];
  const lookup = inverse ? invSubByte : subByte;
  const hasExample = typeof input === "number" && typeof output === "number";
  const high = typeof input === "number" ? input >>> 4 : 0;
  const low = typeof input === "number" ? input & 0x0f : 0;
  const annotate = (side: PairSide, index: number): CellNote => {
    if (index !== byteIndex) {
      return {};
    }
    return side === "before"
      ? { marked: true, tags: ["input"] }
      : { marked: true, tags: ["result"] };
  };

  return (
    <div className="op-picture__body">
      <BeforeAfterPair
        before={before}
        after={after}
        opName={props.name}
        round={props.round}
        happens={props.happens}
        annotate={annotate}
        couldAffect={props.sel.couldAffect}
        pinned={props.sel.pinned}
        changed={props.sel.changed}
        afterControl={props.sel.afterControl}
        statusBelow={props.belowGrids}
      />
      {hasExample ? (
        <div className="op-lookup">
          <p className="op-picture__label">
            {sboxExample(byteIndex, input, output, inverse)}
          </p>
          <div className="op-chain" aria-label="Lookup of the example byte">
            <span className="op-chip mono">Input {hexByte(input)}</span>
            <span className="op-chip">
              <span className="mono">{(input >>> 4).toString(16)}</span> is the
              row
            </span>
            <span className="op-chip">
              <span className="mono">{(input & 0x0f).toString(16)}</span> is the
              column
            </span>
          </div>
          <SboxRow inverse={inverse} high={high} low={low} lookup={lookup} />
          <p className="op-chip mono">Result {hexByte(output)}</p>
        </div>
      ) : null}
      <Collapsible.Root className="aes-note">
        <Collapsible.Trigger className="aes-note__trigger">
          {PICTURE.sboxToggle}
        </Collapsible.Trigger>
        <Collapsible.Panel className="aes-note__panel">
          <SboxTable
            inverse={inverse}
            markRow={hasExample ? high : undefined}
            markColumn={hasExample ? low : undefined}
          />
        </Collapsible.Panel>
      </Collapsible.Root>
    </div>
  );
}

// One row of the S-box with its column headers 0 to f. On phone the 16 cells stack as two lines of eight,
// each with its own headers, so every cell fits its box. The marked cell is bold with an outline.
function SboxRow(props: {
  inverse: boolean;
  high: number;
  low: number;
  lookup: (value: number) => number;
}) {
  const { inverse, high, low, lookup } = props;
  const digits = "0123456789abcdef";
  const label = inverse ? "Inverse S-box row" : "S-box row";
  // One box per column, with its head over its cell. Phone wraps the 16 boxes into two lines of eight, and
  // from 640px they are one line of sixteen, because the row is one row.
  return (
    <div className="sbox-row" aria-label={`${label} ${digits[high]}`}>
      <p className="sbox-row__label mono">
        {label} {digits[high]}
      </p>
      <ol className="sbox-row__strip mono">
        {Array.from({ length: 16 }, (_, column) => (
          <li key={column} className="sbox-row__column">
            <span
              aria-hidden="true"
              className={
                column === low
                  ? "sbox-row__head sbox-row__head--mark"
                  : "sbox-row__head"
              }
            >
              {digits[column]}
            </span>
            <span
              className={
                column === low
                  ? "sbox-row__cell sbox-row__cell--mark"
                  : "sbox-row__cell"
              }
              data-column={column}
            >
              {hexByte(lookup(16 * high + column))}
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}

// ShiftRows and InvShiftRows. A byte wraps round when it moves past the edge of its row: left past
// column 0 in encrypt, right past column 3 in decrypt. Wrapping bytes are marked in both grids with a
// dashed outline and the tag "wraps". The source is marked from in Before and the target to in After, in both modes.
function ShiftPicture(props: {
  inverse: boolean;
  sel: PictureSelection;
  before: readonly (number | null | undefined)[];
  after: readonly (number | null | undefined)[];
  mode: PictureMode;
  byteIndex: number;
  belowGrids?: ReactNode;
  happens: string;
  name: string;
  round?: number;
}) {
  const { inverse, before, after, byteIndex } = props;
  // The example byte is the target in both modes: its source and its result are marked from and to.
  const target = byteIndex;
  const source = shiftSourceIndex(target, inverse);

  const wrapsFrom = (index: number): boolean => {
    const row = index & 3;
    const col = index >>> 2;
    return inverse ? col + row >= 4 : col < row;
  };

  const annotate = (side: PairSide, index: number): CellNote => {
    if (side === "before") {
      const tags: string[] = [];
      if (index === source) tags.push("from");
      if (wrapsFrom(index)) tags.push("wraps");
      return { marked: index === source, wraps: wrapsFrom(index), tags };
    }
    const wraps = wrapsFrom(shiftSourceIndex(index, inverse));
    const tags: string[] = [];
    if (index === target) tags.push("to");
    if (wraps) tags.push("wraps");
    return { marked: index === target, wraps, tags };
  };

  return (
    <div className="op-picture__body">
      <BeforeAfterPair
        before={before}
        after={after}
        opName={props.name}
        round={props.round}
        happens={props.happens}
        annotate={annotate}
        couldAffect={props.sel.couldAffect}
        pinned={props.sel.pinned}
        changed={props.sel.changed}
        afterControl={props.sel.afterControl}
        statusBelow={props.belowGrids}
      />
      <div className="op-legend">
        <p>
          Dashed outline, tag wraps: the byte moves round to the other end of
          its row.
        </p>
        {target !== null && source !== null ? (
          <>
            <p>
              Bold outline, tag from: the source byte in Before. Bold outline,
              tag to: the target byte in After.
            </p>
            <p className="op-picture__note">
              {shiftSourceLine(target, source)}
            </p>
          </>
        ) : null}
      </div>
    </div>
  );
}

// MixColumns and InvMixColumns: the column before and after in the two state grids, then the matrix
// times the column, then how each output byte is made. Row 0 is open. Rows 1 to 3 are in a closed
// Collapsible, and each shows its four products and the XOR of them.
function MixPicture(props: {
  inverse: boolean;
  sel: PictureSelection;
  before: readonly (number | null | undefined)[];
  after: readonly (number | null | undefined)[];
  byteIndex: number;
  belowGrids?: ReactNode;
  happens: string;
  name: string;
  round?: number;
}) {
  const { inverse, before, after, happens } = props;
  // The example byte names the column that is multiplied and the row whose sum is open.
  const column = columnOf(props.byteIndex);
  const exampleRow = rowOf(props.byteIndex);
  const start = 4 * column;
  const annotate = (_side: PairSide, index: number): CellNote =>
    index >= start && index < start + 4 ? { marked: true } : {};
  const matrix = mixMatrix(inverse);
  const columnBefore = [0, 1, 2, 3].map((i) => before[start + i]);
  const columnAfter = [0, 1, 2, 3].map((i) => after[start + i]);
  const complete = (
    values: readonly (number | null | undefined)[],
  ): values is number[] => values.every((value) => typeof value === "number");
  const beforeBytes = complete(columnBefore) ? columnBefore : null;
  const afterBytes = complete(columnAfter) ? columnAfter : null;
  const haveColumn = beforeBytes !== null;
  const line =
    beforeBytes !== null && afterBytes !== null
      ? mixColumnLine(column, beforeBytes, afterBytes)
      : null;
  const otherRows = [0, 1, 2, 3].filter((row) => row !== exampleRow);
  const sum = (row: number): { parts: string; products: string } | null => {
    if (beforeBytes === null) return null;
    const { terms, result } = mixRowTerms(inverse, beforeBytes, row);
    const hex = hexByte(result);
    return {
      parts: `${terms
        .map((t) => `${hexByte(t.coefficient)}\u00b7${hexByte(t.byte)}`)
        .join(" \u2295 ")} = ${hex}`,
      products: `${terms
        .map((t) => hexByte(t.product))
        .join(" \u2295 ")} = ${hex}`,
    };
  };

  const renderRow = (row: number): ReactNode => {
    const text = sum(row);
    if (text === null) return null;
    return (
      <div key={row} className="op-mix__row">
        <p className="op-mix__name">Row {row} of the output</p>
        <p className="op-mix__sum mono">{text.parts}</p>
        <p className="op-mix__products mono">{text.products}</p>
      </div>
    );
  };

  return (
    <div className="op-picture__body">
      <BeforeAfterPair
        before={before}
        after={after}
        opName={props.name}
        round={props.round}
        happens={happens}
        annotate={annotate}
        couldAffect={props.sel.couldAffect}
        pinned={props.sel.pinned}
        changed={props.sel.changed}
        afterControl={props.sel.afterControl}
        statusBelow={props.belowGrids}
      />
      {/* One equation: the matrix times the column before is the column after. Stacked on phone. */}
      <div className="op-mix">
        <div className="op-mix__matrix">
          <p className="op-picture__label">
            {inverse ? "InvMixColumns matrix" : "MixColumns matrix"}
          </p>
          <div className="aes-scroll">
            <table
              className="op-picture__matrix mono"
              aria-label={
                inverse ? PICTURE.invMixMatrixLabel : PICTURE.mixMatrixLabel
              }
            >
              <tbody>
                {matrix.map((rowValues, row) => (
                  <tr key={row}>
                    {rowValues.map((value, col) => (
                      <td key={col}>{hexByte(value)}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        {haveColumn ? (
          <>
            <span className="op-mix__times" aria-hidden="true">
              {"\u00d7"}
            </span>
            <div className="op-mix__column">
              <p className="op-stage__name">Column before</p>
              <ColumnCells values={columnBefore} first={start} />
            </div>
            <span className="op-mix__times" aria-hidden="true">
              =
            </span>
            <div className="op-mix__column">
              <p className="op-stage__name">Column after</p>
              <ColumnCells values={columnAfter} first={start} />
            </div>
          </>
        ) : null}
      </div>
      {line !== null ? <p className="op-picture__note">{line}</p> : null}
      {haveColumn ? (
        <div className="op-mix__sums">
          <p className="op-picture__label">How each output byte is made</p>
          {renderRow(exampleRow)}
          <Collapsible.Root className="aes-note">
            <Collapsible.Trigger className="aes-note__trigger">
              {`Show the other three rows`}
            </Collapsible.Trigger>
            <Collapsible.Panel className="aes-note__panel">
              {otherRows.map((row) => renderRow(row))}
            </Collapsible.Panel>
          </Collapsible.Root>
        </div>
      ) : null}
    </div>
  );
}

// One column of four bytes, top to bottom, with each byte's index in small text.
function ColumnCells(props: {
  values: readonly (number | null | undefined)[];
  // The state index of the column's first byte, so each cell shows its byte number in the grids above.
  first: number;
}) {
  return (
    <span className="op-mix__cells">
      {props.values.map((value, row) => (
        <span key={row} className="op-cell op-cell--mark op-mix__cell">
          <span className="op-cell__index">{props.first + row}</span>
          <span className="op-cell__value mono">{hexOrBlank(value)}</span>
        </span>
      ))}
    </span>
  );
}
