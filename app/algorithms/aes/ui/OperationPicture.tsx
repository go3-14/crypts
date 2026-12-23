import type { ReactNode } from "react";
import { Collapsible } from "@base-ui/react/collapsible";
import { invSubByte, shiftSourceIndex, subByte } from "../../../engine/aes";
import { Icon } from "../../../ui/Icon";
import {
  PICTURE,
  baseOperationId,
  hexByte,
  mixColumnLine,
  operationNameFor,
  sboxExample,
  shiftSourceLine,
  type AesDirection,
} from "../copy";
import { mixMatrix } from "../formula";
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
  // The byte the step is on, 0 to 15. Used by SubBytes and ShiftRows in byte mode, and as the example
  // byte in operation mode.
  byteIndex?: number;
  // The column the step is on, 0 to 3. Used by MixColumns.
  column?: number;
  mode?: PictureMode;
  // Accepted so the page can pass the step's round and rounds. A picture does not need them.
  round?: number;
  nr?: number;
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
function hexOrBlank(value: number | undefined): string {
  return value === undefined ? "" : hexByte(value);
}

// The picture for one operation. It is a separate block under the grids and shows one idea. An
// operation with no picture here (start is shown, AddRoundKey is not) returns null, so the listing
// text alone is shown.
export function OperationPicture(props: OperationPictureProps) {
  const base = baseOperationId(props.op);
  const direction = props.direction;
  const mode = props.mode ?? "operation";
  const byteIndex = indexOr0(props.byteIndex, 16);
  const column = indexOr0(props.column, 4);
  const inverse = base.startsWith("inv-");
  const name = operationNameFor(direction, base);

  let body: ReactNode;
  switch (base) {
    case "load":
      body = <StartPicture />;
      break;
    case "sub":
    case "inv-sub":
      body = (
        <SubPicture
          inverse={inverse}
          before={props.before}
          after={props.after}
          byteIndex={byteIndex}
        />
      );
      break;
    case "shift":
    case "inv-shift":
      body = (
        <ShiftPicture
          inverse={inverse}
          before={props.before}
          mode={mode}
          byteIndex={byteIndex}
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

// Start: the 16 byte numbers in column order. Byte 0 is row 0, column 0.
function StartPicture() {
  return (
    <div className="op-picture__body">
      <p className="op-picture__label">{PICTURE.start}</p>
      <ol className="op-picture__index" aria-label="Byte numbers, row by row">
        {Array.from({ length: 16 }, (_, position) => {
          const row = position >>> 2;
          const col = position & 3;
          const index = row + 4 * col;
          return (
            <li key={position} className="op-picture__index-cell mono">
              {index}
            </li>
          );
        })}
      </ol>
    </div>
  );
}

// SubBytes and InvSubBytes: one row of the S-box, the row of the example byte, with the example's
// column selected, and the full table in a closed Collapsible.
function SubPicture(props: {
  inverse: boolean;
  before: readonly number[];
  after: readonly number[];
  byteIndex: number;
}) {
  const { inverse, before, after, byteIndex } = props;
  const input = before[byteIndex];
  const output = after[byteIndex];
  const lookup = inverse ? invSubByte : subByte;
  const hasExample = input !== undefined && output !== undefined;
  const high = input === undefined ? 0 : input >>> 4;
  const low = input === undefined ? 0 : input & 0x0f;

  return (
    <div className="op-picture__body">
      {hasExample ? (
        <>
          <p className="op-picture__label">
            {sboxExample(byteIndex, input, output, inverse)}
          </p>
          <p className="op-picture__caption mono">
            S-box row {high.toString(16)}
          </p>
          <div className="aes-scroll">
            <ol
              className="op-picture__sbox-row mono"
              aria-label={`S-box row ${high.toString(16)}`}
            >
              {Array.from({ length: 16 }, (_, column) => {
                const selected = column === low;
                return (
                  <li
                    key={column}
                    className={
                      selected
                        ? "op-picture__sbox-cell op-picture__sbox-cell--selected"
                        : "op-picture__sbox-cell"
                    }
                  >
                    {hexByte(lookup(16 * high + column))}
                  </li>
                );
              })}
            </ol>
          </div>
        </>
      ) : null}
      <Collapsible.Root className="aes-note">
        <Collapsible.Trigger className="aes-note__trigger">
          {PICTURE.sboxToggle}
        </Collapsible.Trigger>
        <Collapsible.Panel className="aes-note__panel">
          <SboxTable inverse={inverse} />
        </Collapsible.Panel>
      </Collapsible.Root>
    </div>
  );
}

// ShiftRows and InvShiftRows: four rows of four bytes. Row r moves r bytes, left in encrypt and right
// in decrypt. In byte mode the byte that moves is outlined at its source and its destination.
function ShiftPicture(props: {
  inverse: boolean;
  before: readonly number[];
  mode: PictureMode;
  byteIndex: number;
}) {
  const { inverse, before, mode, byteIndex } = props;
  const target = mode === "byte" ? byteIndex : null;
  const source = target === null ? null : shiftSourceIndex(target, inverse);
  const arrowClass = inverse
    ? "op-picture__arrow"
    : "op-picture__arrow op-picture__arrow--left";

  return (
    <div className="op-picture__body">
      <p className="op-picture__label">
        {inverse ? PICTURE.shiftDecrypt : PICTURE.shiftEncrypt}
      </p>
      <ol className="op-picture__rows" aria-label="State rows">
        {[0, 1, 2, 3].map((row) => (
          <li key={row} className="op-picture__row">
            <span className="op-picture__row-name">Row {row}</span>
            <span className="op-picture__cells">
              {[0, 1, 2, 3].map((col) => {
                const index = row + 4 * col;
                const classes = ["op-picture__cell", "mono"];
                if (index === target) {
                  classes.push("op-picture__cell--dest");
                }
                if (index === source) {
                  classes.push("op-picture__cell--source");
                }
                return (
                  <span key={col} className={classes.join(" ")}>
                    {hexOrBlank(before[index])}
                  </span>
                );
              })}
            </span>
            <span className="op-picture__move">
              {row === 0 ? (
                PICTURE.shiftStays
              ) : (
                <>
                  <span className={arrowClass}>
                    <Icon name="arrow_forward" />
                  </span>
                  <span>{row === 1 ? "1 byte" : `${row} bytes`}</span>
                </>
              )}
            </span>
          </li>
        ))}
      </ol>
      {target !== null && source !== null ? (
        <p className="op-picture__note">{shiftSourceLine(target, source)}</p>
      ) : null}
    </div>
  );
}

// MixColumns and InvMixColumns: the fixed matrix times one column, as mono text, then the column
// before and after. The matrix is read from the engine's own MixColumns helpers.
function MixPicture(props: {
  inverse: boolean;
  before: readonly number[];
  after: readonly number[];
  column: number;
}) {
  const { inverse, before, after, column } = props;
  const matrix = mixMatrix(inverse);
  const start = 4 * column;
  const columnBefore = [0, 1, 2, 3].map((i) => before[start + i]);
  const columnAfter = [0, 1, 2, 3].map((i) => after[start + i]);
  const complete = (
    values: readonly (number | undefined)[],
  ): values is number[] => values.every((value) => value !== undefined);
  const line =
    complete(columnBefore) && complete(columnAfter)
      ? mixColumnLine(column, columnBefore, columnAfter)
      : null;

  return (
    <div className="op-picture__body">
      <div className="op-picture__mix">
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
        <span className="op-picture__operator" aria-hidden="true">
          x
        </span>
        <ColumnCells values={columnBefore} />
        <span className="op-picture__operator" aria-hidden="true">
          =
        </span>
        <ColumnCells values={columnAfter} />
      </div>
      {line !== null ? <p className="op-picture__label">{line}</p> : null}
    </div>
  );
}

// One column of four bytes, top to bottom.
function ColumnCells(props: { values: readonly (number | undefined)[] }) {
  return (
    <span className="op-picture__column">
      {props.values.map((value, row) => (
        <span key={row} className="op-picture__cell mono">
          {hexOrBlank(value)}
        </span>
      ))}
    </span>
  );
}
