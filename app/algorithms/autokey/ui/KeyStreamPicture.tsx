/// <reference types="vite/client" />
// The Autokey key stream picture: one picture for the Plaintext, Key and Ciphertext rows, stacked in the same
// columns. It shows a window of up to 15 letters (8 at phone width) that follows the current step, and the
// current column is outlined. The one link line of the step joins plaintext letter i-k to key letter i. It is
// drawn only for the current step, in the gap between the plaintext row and the key row, so it crosses no text.
// Every cell comes from the trace step; nothing here recalculates the cipher. The line is measured after the
// render, in an effect, so nothing reads the window while rendering.
import { useLayoutEffect, useRef, useState } from "react";
import type { Step, TapePane } from "../../../trace/types";
import { Marker } from "../../../ui/views/TapeRow";
import { useNarrow } from "../../../ui/useNarrow";
import "./KeyStreamPicture.css";

export interface KeyStreamPictureProps {
  // The trace step for the current letter. It carries the three tapes and the link for that letter.
  step: Step;
  mode: "encrypt" | "decrypt";
  // The primer as shown in the primer field, 1 to 12 letters.
  primer: string;
}

// The window width at desktop and at phone width.
const WIDE_WINDOW = 15;
const PHONE_WINDOW = 8;

export const KEY_PICTURE_CAPTION =
  "The key row is the primer, then the plaintext itself. Each line shows the plaintext letter that became the key letter.";
export const KEY_PICTURE_DECRYPT_LINE =
  "In decryption each recovered letter joins the key, so the key grows as you read.";
export const KEY_PICTURE_OUTSIDE_LINE =
  "The plaintext letter for the current key letter is left of this window.";

interface LinePoints {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

interface Rows {
  plain: TapePane;
  key: TapePane;
  cipher: TapePane;
  // The processed count: the letters the step has handled. Zero at the start.
  done: number;
}

// The three tapes by their role, so the picture reads the encrypt and the decrypt trace alike.
function rowsOf(step: Step): Rows | undefined {
  const tapes = step.panes.filter(
    (pane): pane is TapePane => pane.kind === "tape",
  );
  const byRole = (role: TapePane["role"]) =>
    tapes.find((pane) => pane.role === role);
  const plain = byRole("plain");
  const key = byRole("key");
  const cipher = byRole("cipher");
  if (plain === undefined || key === undefined || cipher === undefined) {
    return undefined;
  }
  // The output tape is the one that fills as letters are handled, in both modes.
  const done = tapes.find((pane) => pane.id === "out")?.filled ?? 0;
  return { plain, key, cipher, done };
}

// The window of letters to draw. It ends at the letter the step has just handled, so the picture grows to
// the right and slides once the window is full. Before the window is full it starts at the first letter.
export function windowOf(
  done: number,
  count: number,
  width: number,
): { start: number; end: number } {
  const current = done - 1;
  const start = Math.max(0, current - (width - 1));
  const end = Math.min(count, start + width);
  return { start, end };
}

export function KeyStreamPicture({
  step,
  mode,
  primer,
}: KeyStreamPictureProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [line, setLine] = useState<LinePoints | null>(null);
  const narrow = useNarrow();
  const rows = rowsOf(step);

  // The link for this letter. A primer letter has no link into the plaintext, so it draws no line.
  const derived = step.links.find((link) => link.to.pane === "key");
  const count = rows?.plain.cells.length ?? 0;
  const width = narrow ? PHONE_WINDOW : WIDE_WINDOW;
  const { start, end } = rows
    ? windowOf(rows.done, count, width)
    : { start: 0, end: 0 };
  const current = rows ? rows.done - 1 : -1;
  const sourceIndex =
    derived !== undefined &&
    rows !== undefined &&
    derived.from[0]?.pane === rows.plain.id
      ? derived.from[0].cell
      : undefined;
  const keyIndex = derived?.to.cell;
  const drawn =
    sourceIndex !== undefined &&
    keyIndex !== undefined &&
    sourceIndex >= start &&
    sourceIndex < end &&
    keyIndex >= start &&
    keyIndex < end;

  useLayoutEffect(() => {
    const root = rootRef.current;
    if (root === null || !drawn || sourceIndex === undefined) {
      setLine(null);
      return;
    }
    const measure = () => {
      const from = cellEdge(root, "plain", sourceIndex, "bottom");
      const to =
        keyIndex === undefined ? null : cellEdge(root, "key", keyIndex, "top");
      setLine(
        from !== null && to !== null
          ? { x1: from.x, y1: from.y, x2: to.x, y2: to.y }
          : null,
      );
    };
    measure();
    // A resize observer on the rows catches every layout change, the window resize included.
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(root);
    return () => observer.disconnect();
    // The line is measured again when the step, the window or the link changes.
  }, [step.id, drawn, sourceIndex, keyIndex, start, end]);

  if (rows === undefined) return null;

  const { plain, key, cipher } = rows;
  const name = `Key stream, ${count} letters: primer ${primer}, then plaintext letters`;
  const spokenLink =
    sourceIndex !== undefined && keyIndex !== undefined
      ? `key letter ${keyIndex + 1}, the plaintext letter ${sourceIndex + 1}`
      : "";
  const columns = end - start;
  const template = {
    gridTemplateColumns: `auto repeat(${columns}, minmax(var(--kp-cell-min), 2.25rem))`,
  };
  const indexes = Array.from(
    { length: columns },
    (_, offset) => start + offset,
  );

  // One cell of a row. A cell past the row's filled count is blank.
  const cellOf = (
    row: TapePane,
    index: number,
    rowName: "plain" | "key" | "cipher",
    extra: string,
  ) => {
    const filled = row.filled ?? row.cells.length;
    const shown = index < filled;
    const letter = shown ? String(row.cells[index] ?? "") : "";
    const isCurrent = index === current;
    const classes = ["kp-cell", extra, isCurrent ? "kp-cell--current" : ""]
      .filter(Boolean)
      .join(" ");
    return (
      <span
        key={`${rowName}-${index}`}
        className={classes}
        data-kp-row={rowName}
        data-kp-col={index}
      >
        {letter}
      </span>
    );
  };

  return (
    <div className="kp" role="group" aria-label={name}>
      <div className="kp-grid" ref={rootRef} style={template}>
        <span className="kp-label kp-label--plain">
          <Marker role="plain" />
          Plaintext
        </span>
        {indexes.map((index) =>
          cellOf(plain, index, "plain", "kp-cell--plain"),
        )}
        <span className="kp-label kp-label--key">
          <Marker role="key" />
          Key
        </span>
        {indexes.map((index) =>
          cellOf(
            key,
            index,
            "key",
            index < primer.length ? "kp-cell--primer" : "kp-cell--copied",
          ),
        )}
        <span className="kp-label kp-label--cipher">
          <Marker role="cipher" />
          Ciphertext
        </span>
        {indexes.map((index) =>
          cellOf(cipher, index, "cipher", "kp-cell--cipher"),
        )}
        {line !== null ? (
          <svg className="kp-links" aria-hidden="true" focusable="false">
            <line
              key={step.id}
              className="kp-link"
              x1={line.x1}
              y1={line.y1}
              x2={line.x2}
              y2={line.y2}
            />
          </svg>
        ) : null}
      </div>
      <p className="kp-legend label-muted">
        <span className="kp-swatch kp-swatch--primer" aria-hidden="true" />
        primer
        <span className="kp-swatch kp-swatch--derived" aria-hidden="true" />
        from plaintext
      </p>
      <p className="label-muted kp-caption">{KEY_PICTURE_CAPTION}</p>
      {sourceIndex !== undefined && !drawn ? (
        <p className="label-muted kp-caption">{KEY_PICTURE_OUTSIDE_LINE}</p>
      ) : null}
      {mode === "decrypt" ? (
        <p className="label-muted kp-decrypt-line">
          {KEY_PICTURE_DECRYPT_LINE}
        </p>
      ) : null}
      <p className="kp-sr-only">{spokenLink}</p>
    </div>
  );
}

// The point at the bottom or top middle of a drawn cell, relative to the picture. Null when the cell is not
// drawn in the window.
function cellEdge(
  root: HTMLElement,
  rowName: "plain" | "key",
  index: number,
  edge: "top" | "bottom",
): { x: number; y: number } | null {
  const cell = root.querySelector<HTMLElement>(
    `[data-kp-row="${rowName}"][data-kp-col="${index}"]`,
  );
  if (cell === null) return null;
  const box = root.getBoundingClientRect();
  const rect = cell.getBoundingClientRect();
  return {
    x: rect.left - box.left + rect.width / 2,
    y: (edge === "top" ? rect.top : rect.bottom) - box.top,
  };
}
