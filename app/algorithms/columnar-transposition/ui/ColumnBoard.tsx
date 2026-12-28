// The columnar board. It has two modes, and each mode has one reading.
//
// "grid" (How it works, items 1 to 3): the plaintext is written in rows of the keyword's length. The keyword sets
// the width, its letters sit above the columns, and each column's key number sits below it. The reading is the
// columns in key order, which is the ciphertext. The board does not move.
//
// "hand" (How it breaks, the hand method): the ciphertext is cut into columns and the learner moves them. Each
// column is a block of ciphertext letters. Its length is the length of the grid column in its slot, so after each
// move the ciphertext is cut again. The reading is the rows across the columns in their current order, which is the
// plaintext if the order is right. The readout and the score come from the committed order only, so they change
// after a drop or a button press and not after each arrow press.
//
// The board is pure display over the engine: it applies moves to the column order and never changes a letter.
import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { NumberField } from "@base-ui/react/number-field";
import {
  COLUMN_WIDTH_MAX,
  COLUMN_WIDTH_MIN,
  columnarDecrypt,
  columnarEncrypt,
  columnarOrderFromKeyword,
} from "../../../engine/columnar";
import { lettersOf } from "../../../engine/vigenere";
import type { ScoreFn } from "../../../engine/substitution-search";
import { digramScore } from "../../../analysis/digramScore";
import type { GridPane, Step, TapePane } from "../../../trace/types";
import { columnMove, keywordForOrder } from "../attacks/anagramSearch";
import "./ColumnBoard.css";

// The width the hand method starts with. It is not the practice width, so the learner has to find it.
export const COLUMN_BOARD_DEFAULT_WIDTH = 5;
// The number of letters in the readout preview.
export const COLUMN_PREVIEW_LETTERS = 32;

export type ColumnBoardMode = "grid" | "hand";

export interface ColumnBoardProps {
  mode: ColumnBoardMode;
  // grid: the plaintext. hand: the ciphertext the learner works on.
  text: string;
  // grid only: the keyword. Its letters set the width and the key order.
  keyword?: string;
  // hand only: the width the Try a width field starts with.
  initialWidth?: number;
  // hand only: the quadgram score of a reading. Without it the readout shows only the letter pair score, which needs
  // no table.
  scoreFn?: ScoreFn | null;
  // grid only: one step of the encrypt trace. The grid then shows that step. Without it the grid is static.
  step?: Step;
}

// The copy the board shows. Strings are from UI-SPEC section 6, columnar page.
const GRID_READING_LEAD =
  "Read the columns in key order. Column 1 first, then column 2, and so on. The ciphertext is those letters in that order.";
const GRID_CAPTION =
  "The letters are the same before and after. Only their places change.";
const WIDTH_LABEL = "Try a width";
const WIDTH_ERROR = "Enter a whole number from 2 to 12.";
const RECUT_SENTENCE =
  "The text is not a multiple of this width, so the columns are cut again after each move.";
const SHORT_SENTENCE =
  "The text is shorter than the width. Some columns hold one letter or none.";
const EMPTY_TEXT = "Enter text to make a grid.";
const HAND_HEADING = "Move the columns by hand";
const HAND_INTRO =
  "Each column is a block of letters. Move the columns into an order that reads like English. Words that run across two columns are a sign that the order is right.";
const MOVE_LEFT = "Move left";
const MOVE_RIGHT = "Move right";
const RESET_ORDER = "Reset the order";
const READOUT_LEAD = "Reading the columns in this order gives:";
const SCORE_LINE_LEAD = "Higher is closer to English.";
// One short muted line on why letter pairs help when two columns are joined (the hand board only).
const PAIRS_NOTE =
  "When two columns belong together, their letters sit side by side, so common pairs such as TH appear at the join.";

// A column move in progress. A keyboard pick-up shows the column at its pending slot. A pointer drag keeps the
// committed order, moves the column with the pointer (dx, in pixels from the press) and marks the slot it would
// drop into. Either way the move is committed on drop.
interface Pending {
  block: number;
  // The slot the column came from, and the slot it would drop into now.
  from: number;
  to: number;
  // The number the column had when it was picked up. Announcements use it.
  name: number;
  source: "key" | "pointer";
  stamp: string;
  // Pointer drags only: how far the pointer has moved from the press, in pixels.
  dx: number;
}

// The identity arrangement: slot s holds block s.
export function identityArrangement(width: number): number[] {
  return Array.from({ length: width }, (_, i) => i);
}

// The length of each grid column for a text of n letters and a width w. The first n mod w columns are one letter
// longer, as the grid fills row by row.
export function gridColumnLengths(n: number, width: number): number[] {
  const base = Math.floor(n / width);
  const extra = n % width;
  return Array.from({ length: width }, (_, k) => base + (k < extra ? 1 : 0));
}

// The slot each block sits in. arrangement[slot] is the block in that slot.
function slotOfBlock(arrangement: readonly number[]): number[] {
  const slots = new Array<number>(arrangement.length).fill(0);
  arrangement.forEach((block, slot) => {
    slots[block] = slot;
  });
  return slots;
}

// The strip of ciphertext each block holds. Blocks are taken in ciphertext order, and a block's length is the
// length of the grid column in the slot it sits in. This is the cut the learner sees.
export function stripsFor(
  letters: string,
  arrangement: readonly number[],
): string[] {
  const width = arrangement.length;
  const lengths = gridColumnLengths(letters.length, width);
  const slots = slotOfBlock(arrangement);
  const strips: string[] = [];
  let start = 0;
  for (let block = 0; block < width; block += 1) {
    const length = lengths[slots[block] ?? 0] ?? 0;
    strips.push(letters.slice(start, start + length));
    start += length;
  }
  return strips;
}

// The plaintext a committed arrangement gives. It is columnarDecrypt with the order the arrangement implies:
// block i fills the grid column in its slot.
export function readingFor(
  letters: string,
  arrangement: readonly number[],
): string {
  const order = slotOfBlock(arrangement);
  return columnarDecrypt(letters, keywordForOrder(order));
}

function indicesOf(text: string): Uint8Array {
  const out = new Uint8Array(text.length);
  for (let i = 0; i < text.length; i += 1) {
    out[i] = text.charCodeAt(i) - 65;
  }
  return out;
}

// The slot whose centre is nearest to a pointer x position.
function nearestSlot(centres: readonly number[], x: number): number {
  let best = 0;
  let bestDistance = Number.POSITIVE_INFINITY;
  centres.forEach((centre, slot) => {
    const distance = Math.abs(centre - x);
    if (distance < bestDistance) {
      bestDistance = distance;
      best = slot;
    }
  });
  return best;
}

export function ColumnBoard(props: ColumnBoardProps) {
  if (props.mode === "grid") {
    return (
      <GridBoard
        text={props.text}
        keyword={props.keyword ?? ""}
        step={props.step}
      />
    );
  }
  return (
    <HandBoard
      text={props.text}
      initialWidth={props.initialWidth ?? COLUMN_BOARD_DEFAULT_WIDTH}
      scoreFn={props.scoreFn ?? null}
    />
  );
}

// The grid for How it works. Without a step it is a static picture: the whole grid and the whole reading. With a
// step it shows that step of the encrypt trace (app/algorithms/columnar-transposition/trace.ts): the grid cells the
// trace has written so far, the cell and column the step marks, and the reading letters emitted so far. The step's
// own panes and marks are read as they are. The only thing computed here is the key number under each column.
function GridBoard({
  text,
  keyword,
  step,
}: {
  text: string;
  keyword: string;
  step: Step | undefined;
}) {
  const gridPane = step?.panes.find(
    (pane): pane is GridPane => pane.kind === "grid",
  );
  const outPane = step?.panes.find(
    (pane): pane is TapePane => pane.kind === "tape" && pane.id === "out",
  );
  const followed = step !== undefined && gridPane !== undefined;

  const keyLetters = lettersOf(keyword);
  let order: number[];
  try {
    order = columnarOrderFromKeyword(keyword);
  } catch {
    return (
      <p className="column-board__message" role="status">
        Use 2 to 12 letters, and letters only.
      </p>
    );
  }
  const letters = lettersOf(text);
  if (!followed && letters.length === 0) {
    return <p className="column-board__message">{EMPTY_TEXT}</p>;
  }
  const width = followed ? gridPane.cols : order.length;
  const rows = followed ? gridPane.rows : Math.ceil(letters.length / width);
  // The key number of each column is its place in the reading order.
  const keyNumber = new Array<number>(width).fill(0);
  order.forEach((column, place) => {
    keyNumber[column] = place + 1;
  });

  // The cells: the trace's own grid cells when following a step, otherwise the plaintext in rows.
  const cells: (string | null)[] = followed
    ? gridPane.cells.map((value) => (value === null ? null : String(value)))
    : Array.from({ length: rows * width }, (_, index) =>
        index < letters.length ? letters.charAt(index) : null,
      );
  const stepMarks = followed ? step.marks : [];
  const gridMarks = stepMarks.filter((mark) => mark.ref.pane === "grid");
  const markedCell = gridMarks[0];
  const markedColumn =
    markedCell === undefined ? -1 : markedCell.ref.cell % width;
  const markOf = (cell: number): "read" | "write" | undefined => {
    const found = gridMarks.find((mark) => mark.ref.cell === cell);
    return found?.mark === "read" || found?.mark === "write"
      ? found.mark
      : undefined;
  };

  // The reading: the emitted letters when following a step, otherwise the whole ciphertext.
  const reading = followed
    ? (outPane?.cells.slice(0, outPane.filled ?? 0).map(String) ?? [])
    : columnarEncrypt(text, keyword).split("");
  const outMarks = followed
    ? stepMarks.filter((mark) => mark.ref.pane === "out")
    : [];

  return (
    <div className="column-board column-board--grid">
      <div
        role="group"
        aria-label={`Columnar grid, width ${width}, ${rows} rows, ${followed ? gridPane.cells.filter((value) => value !== null).length : letters.length} letters. Keyword ${keyLetters}.`}
        className="column-board__grid"
        style={{ gridTemplateColumns: `repeat(${width}, var(--cb-cell))` }}
      >
        {keyLetters.split("").map((letter, column) => (
          <span
            key={`key-${column}`}
            className={
              column === markedColumn
                ? "column-board__key-letter column-board__key-letter--active"
                : "column-board__key-letter"
            }
            style={{ gridColumn: column + 1, gridRow: 1 }}
          >
            {letter}
          </span>
        ))}
        {Array.from({ length: rows * width }, (_, index) => {
          const row = Math.floor(index / width);
          const column = index % width;
          const letter = cells[index] ?? null;
          const mark = markOf(index);
          const classes = ["column-board__cell"];
          if (letter === null) {
            classes.push("column-board__cell--empty");
          } else {
            classes.push("column-board__cell--plain");
          }
          if (followed && column === markedColumn) {
            classes.push("column-board__cell--column");
          }
          if (mark === "write") classes.push("column-board__cell--write");
          if (mark === "read") classes.push("column-board__cell--read");
          return letter === null ? (
            <span
              key={`cell-${index}`}
              className={classes.join(" ")}
              style={{ gridColumn: column + 1, gridRow: row + 3 }}
            />
          ) : (
            <span
              key={`cell-${index}`}
              className={classes.join(" ")}
              aria-current={mark === undefined ? undefined : "step"}
              style={{ gridColumn: column + 1, gridRow: row + 3 }}
            >
              {letter}
            </span>
          );
        })}
        {keyNumber.map((number, column) => (
          <span
            key={`num-${column}`}
            className="column-board__key-number mono"
            style={{ gridColumn: column + 1, gridRow: 2 }}
          >
            {number}
          </span>
        ))}
      </div>
      <p>{GRID_READING_LEAD}</p>
      <p className="column-board__reading mono">
        {reading.map((letter, index) => {
          const written = outMarks.some(
            (mark) => mark.ref.cell === index && mark.mark === "write",
          );
          return (
            <span
              key={`out-${index}`}
              className={
                written
                  ? "column-board__cell column-board__cell--cipher column-board__cell--write"
                  : "column-board__cell column-board__cell--cipher"
              }
            >
              {letter}
            </span>
          );
        })}
      </p>
      <p className="column-board__caption">{GRID_CAPTION}</p>
    </div>
  );
}

// The hand board shows this many rows of each column until the learner asks for all of them. A column's rows are
// the letters of its strip, so a strip is cut to this many letters. Moves still use the whole column.
export const COLUMN_BOARD_SHOWN_ROWS = 15;

// The hand board. The learner moves columns by pointer, by keyboard, or with the Move buttons.
function HandBoard({
  text,
  initialWidth,
  scoreFn,
}: {
  text: string;
  initialWidth: number;
  scoreFn: ScoreFn | null;
}) {
  const baseId = useId();
  const fieldId = `${baseId}-width`;
  const errorId = `${baseId}-width-error`;
  const letters = useMemo(() => lettersOf(text), [text]);
  const count = letters.length;

  const [width, setWidth] = useState(initialWidth);
  const [draft, setDraft] = useState<number | null>(initialWidth);
  const widthValid =
    draft !== null &&
    Number.isInteger(draft) &&
    draft >= COLUMN_WIDTH_MIN &&
    draft <= COLUMN_WIDTH_MAX;

  // The order resets when the text or the width changes. stamp names the text and the width.
  const stamp = `${letters}|${width}`;
  const [saved, setSaved] = useState<{ stamp: string; arrangement: number[] }>(
    () => ({ stamp, arrangement: identityArrangement(width) }),
  );
  const arrangement =
    saved.stamp === stamp ? saved.arrangement : identityArrangement(width);

  const [showAll, setShowAll] = useState(false);
  const totalRows = Math.ceil(count / width);
  const rowLimit = showAll ? totalRows : COLUMN_BOARD_SHOWN_ROWS;
  const [pendingState, setPending] = useState<Pending | null>(null);
  const pending =
    pendingState !== null && pendingState.stamp === stamp ? pendingState : null;
  const [announcement, setAnnouncement] = useState("");

  const headers = useRef(new Map<number, HTMLButtonElement>());
  const columns = useRef(new Map<number, HTMLDivElement>());
  const lefts = useRef(new Map<number, number>());
  const animate = useRef(false);
  // The pointer offset of the column that was dragged. A slide after a drop starts from where the column was
  // released, not from its origin slot. It is cleared once the slide has used it.
  const dragOffset = useRef<{ block: number; dx: number }>({
    block: -1,
    dx: 0,
  });
  const dragStop = useRef<(() => void) | null>(null);
  // A pointer drag still in progress is ended when the board leaves the page.
  useEffect(() => () => dragStop.current?.(), []);

  // A keyboard pick-up previews the moved order. A pointer drag keeps the committed order and moves one column.
  const shown =
    pending && pending.source === "key"
      ? columnMove(arrangement, pending.from, pending.to)
      : arrangement;
  // The column that sits in the slot a pointer drag would drop into. It gets the drop marker.
  const dropTarget =
    pending && pending.source === "pointer" && pending.to !== pending.from
      ? arrangement[pending.to]
      : undefined;
  const strips = useMemo(() => stripsFor(letters, shown), [letters, shown]);
  const committedReading = useMemo(
    () => (count === 0 ? "" : readingFor(letters, arrangement)),
    [letters, arrangement, count],
  );
  const preview = committedReading.slice(0, COLUMN_PREVIEW_LETTERS);
  const score = useMemo(
    () =>
      scoreFn === null || committedReading.length === 0
        ? null
        : scoreFn(indicesOf(committedReading)),
    [scoreFn, committedReading],
  );
  // The letter pair score needs no table, so it is there from the first render.
  const pairScore = useMemo(
    () =>
      committedReading.length === 0
        ? null
        : digramScore(indicesOf(committedReading)),
    [committedReading],
  );

  // Commits a move: the committed order changes, the readout follows it, and the announcement names the move.
  const commit = useCallback(
    (next: number[], name: number, to: number) => {
      animate.current = true;
      setSaved({ stamp, arrangement: next });
      setPending(null);
      setAnnouncement(
        `Column ${name} is now in position ${to + 1} of ${width}.`,
      );
    },
    [stamp, width],
  );

  // Ends a pending move by drop. A drop onto the same slot only clears the move.
  const drop = useCallback(
    (current: Pending) => {
      if (current.to === current.from) {
        setPending(null);
        setAnnouncement(
          `Column ${current.name} is now in position ${current.to + 1} of ${width}.`,
        );
        return;
      }
      commit(
        columnMove(arrangement, current.from, current.to),
        current.name,
        current.to,
      );
    },
    [arrangement, commit, width],
  );

  // A committed move (a Move button or a drop) slides each column from its old place to its new one in 200ms.
  // Pending moves are not animated, so the pointer and the arrow keys show no delay. The CSS removes the slide
  // for reduced motion. Positions are measured after every render, so the next slide starts from the right place.
  useLayoutEffect(() => {
    const slide = animate.current;
    animate.current = false;
    const carried = dragOffset.current;
    const next = new Map<number, number>();
    for (const block of shown) {
      const element = columns.current.get(block);
      if (element === undefined) continue;
      // offsetLeft ignores transforms, so a column still held at its pointer offset is measured at its slot.
      const left = element.offsetLeft;
      next.set(block, left);
      const before = lefts.current.get(block);
      if (slide && before !== undefined) {
        const from = before + (block === carried.block ? carried.dx : 0);
        if (Math.abs(from - left) > 0.5) {
          element.style.transition = "none";
          element.style.transform = `translateX(${from - left}px)`;
          element.getBoundingClientRect();
          element.style.transition = "";
          element.style.transform = "";
        }
      }
    }
    if (slide) dragOffset.current = { block: -1, dx: 0 };
    lefts.current = next;
  });

  // A pointer drag keeps its own state in the listeners it adds, so the drop always sees the latest target. The
  // order it starts from is the committed order, which does not change during a drag.
  function startPointer(
    event: ReactPointerEvent<HTMLButtonElement>,
    block: number,
    slot: number,
  ) {
    if (event.button !== 0) return;
    dragStop.current?.();
    const base = arrangement;
    const baseStamp = stamp;
    const name = slot + 1;
    const startX = event.clientX;
    const centres = base.map((b) => {
      const rect = headers.current.get(b)?.getBoundingClientRect();
      return rect === undefined ? 0 : rect.left + rect.width / 2;
    });
    let to = slot;
    const stop = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onCancel);
      dragStop.current = null;
    };
    const clearDrag = () => {
      dragOffset.current = { block: -1, dx: 0 };
    };
    // The column follows the pointer on every move (no delay), and the target slot is the nearest slot centre.
    const onMove = (moveEvent: PointerEvent) => {
      const dx = moveEvent.clientX - startX;
      to = nearestSlot(centres, moveEvent.clientX);
      dragOffset.current = { block, dx };
      setPending({
        block,
        from: slot,
        to,
        name,
        source: "pointer",
        stamp: baseStamp,
        dx,
      });
    };
    const onUp = () => {
      stop();
      if (to === slot) {
        clearDrag();
        setPending(null);
        setAnnouncement(
          `Column ${name} is now in position ${slot + 1} of ${width}.`,
        );
        return;
      }
      // The slide after this commit starts from the released offset (dragOffset), so the column does not snap back.
      animate.current = true;
      setSaved({ stamp: baseStamp, arrangement: columnMove(base, slot, to) });
      setPending(null);
      setAnnouncement(
        `Column ${name} is now in position ${to + 1} of ${width}.`,
      );
    };
    const onCancel = () => {
      stop();
      clearDrag();
      setPending(null);
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onCancel);
    dragStop.current = stop;
    dragOffset.current = { block, dx: 0 };
    setPending({
      block,
      from: slot,
      to: slot,
      name,
      source: "pointer",
      stamp,
      dx: 0,
    });
  }

  function onHeaderKey(event: KeyboardEvent<HTMLButtonElement>, block: number) {
    const keys = [
      " ",
      "Spacebar",
      "Enter",
      "Escape",
      "ArrowLeft",
      "ArrowRight",
    ];
    if (!keys.includes(event.key)) return;
    if (pending === null) {
      // Space picks the column up. Enter and the arrows do nothing until then.
      if (event.key !== " " && event.key !== "Spacebar") return;
      event.preventDefault();
      event.stopPropagation();
      const slot = arrangement.indexOf(block);
      setPending({
        block,
        from: slot,
        to: slot,
        name: slot + 1,
        source: "key",
        stamp,
        dx: 0,
      });
      setAnnouncement(
        `Moving column ${slot + 1}. Press Left or Right to move it, Space or Enter to drop it, Escape to cancel.`,
      );
      return;
    }
    if (pending.block !== block) return;
    event.preventDefault();
    event.stopPropagation();
    if (event.key === "ArrowLeft") {
      setPending({ ...pending, to: Math.max(0, pending.to - 1) });
    } else if (event.key === "ArrowRight") {
      setPending({ ...pending, to: Math.min(width - 1, pending.to + 1) });
    } else if (event.key === "Escape") {
      setPending(null);
    } else {
      drop(pending);
    }
  }

  function moveBy(block: number, delta: number) {
    const from = arrangement.indexOf(block);
    const to = from + delta;
    if (to < 0 || to >= width) return;
    commit(columnMove(arrangement, from, to), from + 1, to);
  }

  function reset() {
    animate.current = true;
    setSaved({ stamp, arrangement: identityArrangement(width) });
    setPending(null);
  }

  // The class names of one column: picked up or dragged, and the drop marker on the column a drag would displace.
  function columnClass(block: number): string {
    const classes = ["column-board__col"];
    if (pending !== null && pending.block === block) {
      classes.push("column-board__col--moving");
      if (pending.source === "pointer")
        classes.push("column-board__col--dragging");
    }
    if (block === dropTarget && pending !== null) {
      classes.push(
        pending.to < pending.from
          ? "column-board__col--drop-left"
          : "column-board__col--drop-right",
      );
    }
    return classes.join(" ");
  }

  const widthError = !widthValid ? WIDTH_ERROR : null;

  return (
    <div className="column-board column-board--hand">
      <h3 className="column-board__heading">{HAND_HEADING}</h3>
      <p>{HAND_INTRO}</p>

      <div className="column-board__width">
        <label className="column-board__label" htmlFor={fieldId}>
          {WIDTH_LABEL}
        </label>
        <NumberField.Root
          id={fieldId}
          className="column-board__number"
          min={COLUMN_WIDTH_MIN}
          max={COLUMN_WIDTH_MAX}
          allowOutOfRange
          value={draft}
          onValueChange={(value) => {
            setDraft(value);
            if (
              value !== null &&
              Number.isInteger(value) &&
              value >= COLUMN_WIDTH_MIN &&
              value <= COLUMN_WIDTH_MAX &&
              value !== width
            ) {
              setWidth(value);
              setPending(null);
            }
          }}
        >
          <NumberField.Input
            className={
              widthError === null
                ? "column-board__input"
                : "column-board__input column-board__input--invalid"
            }
            aria-invalid={widthError === null ? undefined : true}
            aria-describedby={widthError === null ? undefined : errorId}
          />
        </NumberField.Root>
        {widthError === null ? null : (
          <p id={errorId} className="column-board__error">
            {widthError}
          </p>
        )}
      </div>

      {count === 0 ? (
        <p className="column-board__message">{EMPTY_TEXT}</p>
      ) : (
        <>
          {count % width !== 0 ? (
            <p className="column-board__note">{RECUT_SENTENCE}</p>
          ) : null}
          {count < width ? (
            <p className="column-board__note">{SHORT_SENTENCE}</p>
          ) : null}

          <div
            role="group"
            aria-label={`Columnar grid, width ${width}, ${Math.ceil(count / width)} rows, ${count} letters.`}
            className="column-board__cols"
          >
            {Array.from({ length: width }, (_, block) => {
              const slot = shown.indexOf(block);
              const strip = strips[block] ?? "";
              const first = strip.charAt(0);
              const last = strip.charAt(strip.length - 1);
              const position = slot + 1;
              const isPicked = pending !== null && pending.block === block;
              const name =
                strip.length === 0
                  ? `Column ${position} of ${width}, no letters in this column`
                  : `Column ${position} of ${width}, letters ${first} to ${last} of this column`;
              return (
                <div
                  key={block}
                  ref={(element) => {
                    if (element === null) columns.current.delete(block);
                    else columns.current.set(block, element);
                  }}
                  className={columnClass(block)}
                  style={{
                    order: slot,
                    transform:
                      pending !== null &&
                      pending.source === "pointer" &&
                      pending.block === block
                        ? `translateX(${pending.dx}px)`
                        : undefined,
                  }}
                  data-block={block}
                  data-slot={slot}
                >
                  <button
                    type="button"
                    ref={(element) => {
                      if (element === null) headers.current.delete(block);
                      else headers.current.set(block, element);
                    }}
                    className="column-board__header"
                    aria-label={name}
                    onPointerDown={(event) => startPointer(event, block, slot)}
                    onKeyDown={(event) => onHeaderKey(event, block)}
                  >
                    {isPicked ? "Moving" : `Column ${position} of ${width}`}
                  </button>
                  <div className="column-board__strip" aria-hidden="true">
                    {strip
                      .slice(0, rowLimit)
                      .split("")
                      .map((letter, index) => (
                        <span
                          key={index}
                          className="column-board__cell column-board__cell--cipher"
                        >
                          {letter}
                        </span>
                      ))}
                  </div>
                  <div className="column-board__moves">
                    <button
                      type="button"
                      className="column-board__move"
                      disabled={slot === 0 || pending !== null}
                      onClick={() => moveBy(block, -1)}
                    >
                      {MOVE_LEFT}
                    </button>
                    <button
                      type="button"
                      className="column-board__move"
                      disabled={slot === width - 1 || pending !== null}
                      onClick={() => moveBy(block, 1)}
                    >
                      {MOVE_RIGHT}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="column-board__actions">
            <button
              type="button"
              className="column-board__reset"
              onClick={reset}
            >
              {RESET_ORDER}
            </button>
            {totalRows > COLUMN_BOARD_SHOWN_ROWS && (
              <button
                type="button"
                className="column-board__reset"
                aria-expanded={showAll}
                onClick={() => setShowAll((open) => !open)}
              >
                {showAll
                  ? `Show first ${COLUMN_BOARD_SHOWN_ROWS} rows`
                  : `Show all ${totalRows} rows`}
              </button>
            )}
          </div>

          <div className="column-board__readout">
            <p aria-live="polite">
              {READOUT_LEAD}{" "}
              <span className="mono column-board__preview">{preview}</span>.
            </p>
            {pairScore === null ? null : (
              <p>
                {score === null
                  ? `Letter pair score: ${pairScore.toFixed(1)}. ${SCORE_LINE_LEAD}`
                  : `Quadgram score: ${score.toFixed(1)}. Letter pair score: ${pairScore.toFixed(1)}. ${SCORE_LINE_LEAD}`}
              </p>
            )}
            {pairScore === null ? null : (
              <p className="column-board__pairs label-muted">{PAIRS_NOTE}</p>
            )}
          </div>
        </>
      )}

      <p className="column-board__status" role="status" aria-live="polite">
        {announcement}
      </p>
    </div>
  );
}
