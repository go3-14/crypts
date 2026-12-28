// The rail fence zigzag and its read-off (How it works items 1 to 3). The zigzag is a picture: one row per
// rail, one column per letter, and no tab stops. The read-off lists the ciphertext letters in reading order,
// and a link line runs from each letter to its place on the zigzag. Every letter and position comes from the
// engine (railGrid and railEncrypt), so nothing here is typed.
import { useLayoutEffect, useRef, useState } from "react";
import {
  RAIL_MAX,
  RAIL_MIN,
  railEncrypt,
  railGrid,
} from "../../../engine/railfence";
import { lettersOf } from "../../../engine/vigenere";
import "./RailZigzag.css";

export interface RailZigzagProps {
  // The rail count, a whole number from RAIL_MIN to RAIL_MAX. Any other value draws nothing: the page owns
  // the error copy for the key field.
  rails: number;
  // The text to draw. Other characters are removed, as the engine does.
  text: string;
}

const READ_COPY =
  "Read the rails one after another, from rail 1 to the last rail. The ciphertext is those letters in that order.";
const CAPTION =
  "The letters go down and up the rails. Reading row by row gives the ciphertext.";

// One link from a zigzag cell to a read-off letter, in pixels from the top left of the zigzag block.
interface LinkLine {
  key: number;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

function isRailCount(rails: number): boolean {
  return Number.isInteger(rails) && rails >= RAIL_MIN && rails <= RAIL_MAX;
}

// The rail of each letter, and the order the rails are read in, both from the engine's grid.
function layoutOf(
  letters: string,
  rails: number,
): { railOfLetter: number[]; readOrder: number[] } {
  const count = letters.length;
  const grid = railGrid(letters, rails);
  const railOfLetter: number[] = [];
  for (let k = 0; k < count; k++) {
    let found = 0;
    for (let r = 0; r < rails; r++) {
      if ((grid[r]?.[k] ?? null) !== null) {
        found = r;
        break;
      }
    }
    railOfLetter.push(found);
  }
  const readOrder: number[] = [];
  for (let r = 0; r < rails; r++) {
    for (let k = 0; k < count; k++) {
      if (railOfLetter[k] === r) readOrder.push(k);
    }
  }
  return { railOfLetter, readOrder };
}

export function RailZigzag({ rails, text }: RailZigzagProps) {
  const blockRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const [lines, setLines] = useState<LinkLine[]>([]);
  const [measured, setMeasured] = useState(false);

  const letters = isRailCount(rails) ? lettersOf(text) : "";
  const drawable = letters.length > 0;

  // Link positions depend on the layout, so they are measured before paint and again on resize and on
  // scroll of the zigzag box. Each zigzag cell carries data-cell="rail-column" and each read-off letter
  // data-out="index".
  useLayoutEffect(() => {
    const block = blockRef.current;
    if (block === null || !drawable) {
      setLines((previous) => (previous.length === 0 ? previous : []));
      return;
    }
    const { railOfLetter, readOrder } = layoutOf(letters, rails);
    const measure = () => {
      const origin = block.getBoundingClientRect();
      const next: LinkLine[] = readOrder.map((k, i) => {
        const cell = block.querySelector<HTMLElement>(
          `[data-cell="${railOfLetter[k] ?? 0}-${k}"]`,
        );
        const out = block.querySelector<HTMLElement>(`[data-out="${i}"]`);
        const from = cell?.getBoundingClientRect();
        const to = out?.getBoundingClientRect();
        return {
          key: i,
          x1: from ? from.left + from.width / 2 - origin.left : 0,
          y1: from ? from.bottom - origin.top : 0,
          x2: to ? to.left + to.width / 2 - origin.left : 0,
          y2: to ? to.top - origin.top : 0,
        };
      });
      setLines(next);
      setMeasured(true);
    };
    measure();
    const scroller = scrollRef.current;
    window.addEventListener("resize", measure);
    scroller?.addEventListener("scroll", measure);
    return () => {
      window.removeEventListener("resize", measure);
      scroller?.removeEventListener("scroll", measure);
    };
  }, [rails, letters, drawable]);

  if (!drawable) {
    return null;
  }
  const count = letters.length;
  const { railOfLetter, readOrder } = layoutOf(letters, rails);
  const cipher = railEncrypt(letters, rails);
  const rows = Array.from({ length: rails }, (_, r) => r);
  const cols = Array.from({ length: count }, (_, k) => k);

  return (
    <div className="rail-zigzag" ref={blockRef}>
      <div className="rail-zigzag__scroll" ref={scrollRef}>
        <table
          className="rail-zigzag__grid"
          aria-label={`Zigzag, ${rails} rails, ${count} letters. Rows are rails.`}
        >
          <tbody>
            {rows.map((r) => (
              <tr key={r}>
                <th scope="row" className="rail-zigzag__rail">
                  {`Rail ${r + 1}`}
                </th>
                {cols.map((k) =>
                  railOfLetter[k] === r ? (
                    <td
                      key={k}
                      data-cell={`${r}-${k}`}
                      className="rail-zigzag__cell rail-zigzag__cell--letter"
                    >
                      {letters.charAt(k)}
                    </td>
                  ) : (
                    <td
                      key={k}
                      className="rail-zigzag__cell rail-zigzag__cell--null"
                    >
                      <span className="rail-zigzag__empty">empty</span>
                    </td>
                  ),
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="rail-zigzag__layer" aria-hidden="true">
        <svg
          className="rail-zigzag__links"
          focusable="false"
          data-measured={measured ? "true" : "false"}
        >
          {lines.map((line) => (
            <line
              key={line.key}
              className="rail-zigzag__link"
              x1={line.x1}
              y1={line.y1}
              x2={line.x2}
              y2={line.y2}
            />
          ))}
        </svg>
      </div>

      <p className="rail-zigzag__intro">{READ_COPY}</p>
      <p className="rail-zigzag__readoff">
        {Array.from(cipher).map((ch, i) => {
          const k = readOrder[i] ?? 0;
          const r = railOfLetter[k] ?? 0;
          return (
            <span
              key={i}
              data-out={i}
              className="rail-zigzag__out"
              aria-label={`Ciphertext letter ${i + 1} is on rail ${r + 1}, position ${k + 1}.`}
            >
              {ch}
            </span>
          );
        })}
      </p>
      <p className="rail-zigzag__caption label-muted">{CAPTION}</p>
    </div>
  );
}
