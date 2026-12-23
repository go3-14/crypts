import type { ReactNode } from "react";
import { Collapsible } from "@base-ui/react/collapsible";
import { invSubByte, shiftSourceIndex, subByte } from "../../../engine/aes";
import { Icon } from "../../../ui/Icon";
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
import { SboxTable } from "./SboxTable";
import "./aes.css";

export type PictureMode = "operation" | "byte";

export interface OperationPictureProps {
  // The listing id of the step, for example sub, sub-last or inv-shift. A -last suffix is allowed.
  op: string;
  direction: AesDirection;
  // The 16 bytes before the operation, and after it. Empty arrays show the picture with no values.
  before: readonly number[];
  after: readonly number[];
  // The byte the step is on, 0 to 15. It is the example byte in operation mode and the step's byte in
  // byte mode.
  byteIndex?: number;
  // The column the step is on, 0 to 3. Used by MixColumns and InvMixColumns.
  column?: number;
  mode?: PictureMode;
  // Accepted so the page can pass the step's round and rounds. The picture does not need them.
  round?: number;
  nr?: number;
}

// How one state cell is drawn. A role gives a bold, outlined cell, a wrap gives a dashed outline and the
// tag "wraps", and the tags are the words shown in the cell, so no cue is colour alone.
interface CellSpec {
  readonly role?: "from" | "to" | "mark";
  readonly wraps?: boolean;
  readonly tags?: readonly string[];
}

const NO_CELL: CellSpec = {};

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
function hexOrBlank(value: number | undefined): string {
  return value === undefined ? "" : hexByte(value);
}

// The picture for one operation. Every picture reads in the same order: the Before state, what
// happens, and the After state. Detail for the operation sits under that stage. An operation with no
// picture here (AddRoundKey, which plan 26 draws) returns null, so the listing text alone is shown.
export function OperationPicture(props: OperationPictureProps) {
  const base = baseOperationId(props.op);
  const direction = props.direction;
  const mode = props.mode ?? "operation";
  const byteIndex = indexOr0(props.byteIndex, 16);
  const column = indexOr0(props.column, 4);
  const inverse = base.startsWith("inv-");
  const name = operationNameFor(direction, base);
  const happens = happensFor(direction, base);

  let body: ReactNode;
  switch (base) {
    case "load":
      body = (
        <StartPicture
          before={props.before}
          after={props.after}
          happens={happens}
        />
      );
      break;
    case "sub":
    case "inv-sub":
      body = (
        <SubPicture
          inverse={inverse}
          before={props.before}
          after={props.after}
          byteIndex={byteIndex}
          happens={happens}
        />
      );
      break;
    case "shift":
    case "inv-shift":
      body = (
        <ShiftPicture
          inverse={inverse}
          before={props.before}
          after={props.after}
          mode={mode}
          byteIndex={byteIndex}
          happens={happens}
        />
      );
      break;
    case "mix":
    case "inv-mix":
      body = (
        <MixPicture
          inverse={inverse}
          before={props.before}
          after={props.after}
          column={column}
          happens={happens}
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

// The Before stage, the happens sentence and the After stage, in that order. The stage is a grid, which
// sits side by side when the picture is wide enough and stacks in reading order when it is not.
function Stage(props: {
  before: ReactNode;
  after: ReactNode;
  happens: string;
}) {
  return (
    <div className="op-stage">
      <div className="op-stage__panel" data-part="before">
        <p className="op-stage__name">Before</p>
        {props.before}
      </div>
      <p className="op-stage__happens">{props.happens}</p>
      <div className="op-stage__panel" data-part="after">
        <p className="op-stage__name">After</p>
        {props.after}
      </div>
    </div>
  );
}

// One state cell: the index in small text, the value in mono, and the tags.
function StateCell(props: {
  grid: "before" | "after" | "input";
  index: number;
  value: number | undefined;
  spec: CellSpec;
}) {
  const { grid, index, value, spec } = props;
  const classes = ["op-cell"];
  if (spec.role !== undefined) {
    classes.push(`op-cell--${spec.role}`);
  }
  if (spec.wraps === true) {
    classes.push("op-cell--wraps");
  }
  return (
    <span
      className={classes.join(" ")}
      data-grid={grid}
      data-index={index}
      data-role={spec.role ?? ""}
      data-wrap={spec.wraps === true ? "true" : "false"}
    >
      <span className="op-cell__index">{index}</span>
      <span className="op-cell__value mono">{hexOrBlank(value)}</span>
      {(spec.tags ?? []).map((tag) => (
        <span key={tag} className="op-cell__tag">
          {tag}
        </span>
      ))}
    </span>
  );
}

// A 4 by 4 state. Row r holds bytes r, r+4, r+8 and r+12, so a column reads down, as the input does.
function StateGrid(props: {
  grid: "before" | "after";
  values: readonly (number | undefined)[];
  cell: (index: number) => CellSpec;
}) {
  const { grid, values, cell } = props;
  const columns = [0, 1, 2, 3];
  return (
    <div className="op-grid" data-state-grid={grid}>
      <div className="op-grid__head" aria-hidden="true">
        <span className="op-grid__corner" />
        {columns.map((col) => (
          <span key={col} className="op-grid__label">
            Col {col}
          </span>
        ))}
      </div>
      {columns.map((row) => (
        <div key={row} className="op-grid__row">
          <span className="op-grid__label">Row {row}</span>
          {columns.map((col) => {
            const index = row + 4 * col;
            return (
              <StateCell
                key={col}
                grid={grid}
                index={index}
                value={values[index]}
                spec={cell(index)}
              />
            );
          })}
        </div>
      ))}
    </div>
  );
}

// Start: the 16 input bytes in order, with column 0 marked, then the state they fill.
function StartPicture(props: {
  before: readonly number[];
  after: readonly number[];
  happens: string;
}) {
  const mark = (index: number): CellSpec =>
    index < 4 ? { role: "mark" } : NO_CELL;
  return (
    <div className="op-picture__body">
      <Stage
        happens={props.happens}
        before={
          <>
            <ol className="op-input" aria-label="Input bytes in order">
              {Array.from({ length: 16 }, (_, index) => (
                <li key={index} className="op-input__item">
                  <StateCell
                    grid="input"
                    index={index}
                    value={props.before[index]}
                    spec={mark(index)}
                  />
                </li>
              ))}
            </ol>
            <p className="op-picture__note">{PICTURE.start}</p>
          </>
        }
        after={
          <>
            <StateGrid grid="after" values={props.after} cell={mark} />
            <p className="op-picture__note">{PICTURE.startExample}</p>
          </>
        }
      />
    </div>
  );
}

// SubBytes and InvSubBytes: the example byte as a lookup. Its input is split into a row digit and a
// column digit, the S-box row is shown with its column headers, the cell is marked, and the result
// follows. The full table sits in a closed Collapsible, with the same row and column marked.
function SubPicture(props: {
  inverse: boolean;
  before: readonly number[];
  after: readonly number[];
  byteIndex: number;
  happens: string;
}) {
  const { inverse, before, after, byteIndex } = props;
  const input = before[byteIndex];
  const output = after[byteIndex];
  const lookup = inverse ? invSubByte : subByte;
  const hasExample = input !== undefined && output !== undefined;
  const high = input === undefined ? 0 : input >>> 4;
  const low = input === undefined ? 0 : input & 0x0f;
  const exampleBefore = (index: number): CellSpec =>
    index === byteIndex ? { role: "mark", tags: ["input"] } : NO_CELL;
  const exampleAfter = (index: number): CellSpec =>
    index === byteIndex ? { role: "mark", tags: ["result"] } : NO_CELL;

  return (
    <div className="op-picture__body">
      <Stage
        happens={props.happens}
        before={
          <StateGrid grid="before" values={before} cell={exampleBefore} />
        }
        after={<StateGrid grid="after" values={after} cell={exampleAfter} />}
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
  return (
    <div className="sbox-row" aria-label={`${label} ${digits[high]}`}>
      <p className="sbox-row__label mono">
        {label} {digits[high]}
      </p>
      {[0, 8].map((start) => (
        <div key={start} className="sbox-row__group">
          <ol className="sbox-row__heads mono" aria-hidden="true">
            {Array.from({ length: 8 }, (_, offset) => {
              const column = start + offset;
              return (
                <li
                  key={column}
                  className={
                    column === low
                      ? "sbox-row__head sbox-row__head--mark"
                      : "sbox-row__head"
                  }
                >
                  {digits[column]}
                </li>
              );
            })}
          </ol>
          <ol className="sbox-row__cells mono">
            {Array.from({ length: 8 }, (_, offset) => {
              const column = start + offset;
              return (
                <li
                  key={column}
                  className={
                    column === low
                      ? "sbox-row__cell sbox-row__cell--mark"
                      : "sbox-row__cell"
                  }
                  data-column={column}
                >
                  {hexByte(lookup(16 * high + column))}
                </li>
              );
            })}
          </ol>
        </div>
      ))}
    </div>
  );
}

// ShiftRows and InvShiftRows. A byte wraps round when it moves past the edge of its row: left past
// column 0 in encrypt, right past column 3 in decrypt. Wrapping bytes are marked in both grids. In byte
// mode the source is marked in Before and the target in After.
function ShiftPicture(props: {
  inverse: boolean;
  before: readonly number[];
  after: readonly number[];
  mode: PictureMode;
  byteIndex: number;
  happens: string;
}) {
  const { inverse, before, after, mode, byteIndex } = props;
  const target = mode === "byte" ? byteIndex : null;
  const source = target === null ? null : shiftSourceIndex(target, inverse);

  const wrapsFrom = (index: number): boolean => {
    const row = index & 3;
    const col = index >>> 2;
    return inverse ? col + row >= 4 : col < row;
  };

  const beforeCell = (index: number): CellSpec => {
    const tags: string[] = [];
    if (index === source) tags.push("from");
    if (wrapsFrom(index)) tags.push("wraps");
    return {
      role: index === source ? "from" : undefined,
      wraps: wrapsFrom(index),
      tags,
    };
  };
  const afterCell = (index: number): CellSpec => {
    const wraps = wrapsFrom(shiftSourceIndex(index, inverse));
    const tags: string[] = [];
    if (index === target) tags.push("to");
    if (wraps) tags.push("wraps");
    return {
      role: index === target ? "to" : undefined,
      wraps,
      tags,
    };
  };

  return (
    <div className="op-picture__body">
      <Stage
        happens={props.happens}
        before={<StateGrid grid="before" values={before} cell={beforeCell} />}
        after={<StateGrid grid="after" values={after} cell={afterCell} />}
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
  before: readonly number[];
  after: readonly number[];
  column: number;
  happens: string;
}) {
  const { inverse, before, after, column, happens } = props;
  const start = 4 * column;
  const inColumn = (index: number): CellSpec =>
    index >= start && index < start + 4 ? { role: "mark" } : NO_CELL;
  const matrix = mixMatrix(inverse);
  const columnBefore = [0, 1, 2, 3].map((i) => before[start + i]);
  const columnAfter = [0, 1, 2, 3].map((i) => after[start + i]);
  const complete = (
    values: readonly (number | undefined)[],
  ): values is number[] => values.every((value) => value !== undefined);
  const beforeBytes = complete(columnBefore) ? columnBefore : null;
  const afterBytes = complete(columnAfter) ? columnAfter : null;
  const haveColumn = beforeBytes !== null;
  const line =
    beforeBytes !== null && afterBytes !== null
      ? mixColumnLine(column, beforeBytes, afterBytes)
      : null;
  const rows = [0, 1, 2, 3];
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
      <Stage
        happens={happens}
        before={<StateGrid grid="before" values={before} cell={inColumn} />}
        after={<StateGrid grid="after" values={after} cell={inColumn} />}
      />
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
          <div className="op-mix__values">
            <div className="op-mix__column">
              <p className="op-stage__name">Before</p>
              <ColumnCells values={columnBefore} />
            </div>
            <span className="op-mix__arrow" aria-hidden="true">
              <Icon name="arrow_forward" />
            </span>
            <div className="op-mix__column">
              <p className="op-stage__name">After</p>
              <ColumnCells values={columnAfter} />
            </div>
          </div>
        ) : null}
      </div>
      {line !== null ? <p className="op-picture__note">{line}</p> : null}
      {haveColumn ? (
        <div className="op-mix__sums">
          <p className="op-picture__label">How each output byte is made</p>
          {renderRow(0)}
          <Collapsible.Root className="aes-note">
            <Collapsible.Trigger className="aes-note__trigger">
              Show rows 1 to 3
            </Collapsible.Trigger>
            <Collapsible.Panel className="aes-note__panel">
              {rows.slice(1).map((row) => renderRow(row))}
            </Collapsible.Panel>
          </Collapsible.Root>
        </div>
      ) : null}
    </div>
  );
}

// One column of four bytes, top to bottom, with each byte's index in small text.
function ColumnCells(props: { values: readonly (number | undefined)[] }) {
  return (
    <span className="op-mix__cells">
      {props.values.map((value, row) => (
        <span key={row} className="op-cell op-cell--mark op-mix__cell">
          <span className="op-cell__index">{row}</span>
          <span className="op-cell__value mono">{hexOrBlank(value)}</span>
        </span>
      ))}
    </span>
  );
}
