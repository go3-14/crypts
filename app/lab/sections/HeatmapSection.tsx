import { useEffect, useRef, useState } from "react";
import {
  Heatmap26,
  type HeatmapCell,
  type HeatmapSource,
} from "../../ui/analysis/Heatmap26";
import type { LabModel } from "../model";
import { ValuesDisclosure } from "./TextAlternatives";

// The digram heatmap (lab section 2). The grid is SVG with one tab stop and arrow keys. The readout
// names the pair and its exact count. It is polite only on keyboard focus, and a pointer hover does
// not announce it (UI-SPEC, Section 2).

const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");
const IDLE_READOUT =
  "Move over a cell, or focus it with the arrow keys, to see its count.";
const NO_PAIRS_READOUT = "Not enough letters for pairs yet.";

type Readout = { text: string; live: boolean };

function percentOf(count: number, total: number): string {
  return total === 0 ? "0.0" : ((100 * count) / total).toFixed(1);
}

function timesText(count: number): string {
  return `${count} ${count === 1 ? "time" : "times"}`;
}

export function HeatmapSection({ model }: { model: LabModel }) {
  const [readout, setReadout] = useState<Readout | null>(null);
  const [scrollCue, setScrollCue] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const total = model.digramPairs;

  // The grid is 648 pixels wide. On a narrower screen the box scrolls, and the cue tells the reader.
  useEffect(() => {
    const scroller = box.current?.querySelector<HTMLElement>(".heatmap26");
    if (!scroller) {
      return;
    }
    const measure = () =>
      setScrollCue(scroller.scrollWidth > scroller.clientWidth);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(scroller);
    return () => observer.disconnect();
  }, []);

  const cellName = ({ row, col, value }: HeatmapCell) =>
    `${LETTERS[row]} then ${LETTERS[col]}: ${timesText(value)}, ${percentOf(value, total)} percent of ${total} pairs.`;

  const onFocus = (cell: HeatmapCell, source: HeatmapSource) => {
    setReadout({
      text: `${LETTERS[cell.row]}${LETTERS[cell.col]}: ${timesText(cell.value)}, ${percentOf(cell.value, total)} percent of ${total} pairs.`,
      live: source === "keyboard",
    });
  };

  const shownReadout =
    total === 0 ? NO_PAIRS_READOUT : (readout?.text ?? IDLE_READOUT);
  const live = total > 0 && readout !== null && readout.live;

  return (
    <div className="lab-heatmap">
      <p className="label-muted">
        Rows are the first letter of a pair, columns the second. Cells that
        stand out more from the background are more common. Spaces and
        punctuation are removed first, so a pair can span a word break.
      </p>

      <div ref={box} className="lab-heatmap__box">
        <Heatmap26
          values={model.digrams}
          labels={LETTERS}
          ariaLabel="Digram counts: first letter by second letter"
          cellName={cellName}
          onFocus={onFocus}
        />
      </div>

      <p
        className="label-muted lab-heatmap__readout"
        data-testid="heatmap-readout"
        aria-live={live ? "polite" : "off"}
      >
        {shownReadout}
      </p>

      {scrollCue ? (
        <p className="label-muted">Scroll to see all letters.</p>
      ) : null}

      <ValuesDisclosure label="Show all counts as a table" narrow={false}>
        <div className="leak-table-wrap lab-heatmap__table-wrap">
          <table className="leak-table leak-table--compact lab-heatmap__table mono">
            <caption className="leak-sr-only">
              Digram counts for every pair of letters
            </caption>
            <thead>
              <tr>
                <th scope="col">First, then second</th>
                {LETTERS.map((letter) => (
                  <th key={`head-${letter}`} scope="col">
                    {letter}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {LETTERS.map((first, row) => (
                <tr key={`row-${first}`}>
                  <th scope="row">{first}</th>
                  {LETTERS.map((second, col) => (
                    <td
                      key={`cell-${first}${second}`}
                      data-label={`${first}${second}`}
                    >
                      {model.digrams[row]?.[col] ?? 0}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </ValuesDisclosure>
    </div>
  );
}
