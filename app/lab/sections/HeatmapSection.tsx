import { useEffect, useMemo, useRef, useState } from "react";
import {
  Heatmap26,
  type HeatmapCell,
  type HeatmapSource,
} from "../../ui/analysis/Heatmap26";
import englishReference from "../data/english-digram-reference.json";
import type { LabModel } from "../model";
import { ValuesDisclosure } from "./TextAlternatives";
import { ViewToggle, type ViewOption } from "./ViewToggle";
import { blockPairCounts, blockPairTotal } from "./digramBlocks";
import { measureLetters, statLine } from "./viewStats";
import type { Measurements } from "../identify/statistics";

// The digram heatmap (lab section 2). The grid is SVG with one tab stop and arrow keys. The readout
// names the pair and its exact count. It is polite only on keyboard focus, and a pointer hover does
// not announce it (UI-SPEC, Section 2).
//
// The "Read pairs as" choice (plan 04-25) changes only the counts passed to Heatmap26. The default is the
// Phase 3 view, which counts every neighbouring pair.

export type { PairView } from "../viewLinks";
import type { PairView } from "../viewLinks";

const PAIR_VIEWS: readonly ViewOption<PairView>[] = [
  { value: "every", label: "Every neighbouring pair" },
  { value: "blocks-from-1", label: "Blocks of two from letter 1" },
  { value: "blocks-from-2", label: "Blocks of two from letter 2" },
];

const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");
const IDLE_READOUT =
  "Move over a cell, or focus it with the arrow keys, to see its count.";
const NO_PAIRS_READOUT = "Not enough letters for pairs yet.";

// The readout remembers the model and the view it was made for. A readout from another text or view is not shown
// (C-01): a changed text must not keep the count of the old text on screen.
type Readout = {
  text: string;
  live: boolean;
  model: LabModel;
  view: PairView;
};

function percentOf(count: number, total: number): string {
  return total === 0 ? "0.0" : ((100 * count) / total).toFixed(1);
}

function timesText(count: number): string {
  return `${count} ${count === 1 ? "time" : "times"}`;
}

export function HeatmapSection({
  model,
  view: viewProp,
  onViewChange,
}: {
  model: LabModel;
  view?: PairView;
  onViewChange?: (view: PairView) => void;
}) {
  const [internalView, setInternalView] = useState<PairView>("every");
  const view = viewProp ?? internalView;
  const [readout, setReadout] = useState<Readout | null>(null);
  const [scrollCue, setScrollCue] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  const isBlocks = view !== "every";
  const blockStart: 0 | 1 = view === "blocks-from-2" ? 1 : 0;
  const counts = useMemo(
    () =>
      isBlocks ? blockPairCounts(model.letters, blockStart) : model.digrams,
    [isBlocks, blockStart, model],
  );
  const total = isBlocks
    ? blockPairTotal(model.letters, blockStart)
    : model.digramPairs;
  const unit = isBlocks ? "blocks" : "pairs";
  const stats = useMemo(() => measureLetters(model.letters), [model.letters]);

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

  function chooseView(next: PairView) {
    setInternalView(next);
    onViewChange?.(next);
    // The cell readout described the old view, so it is cleared.
    setReadout(null);
  }

  const cellName = ({ row, col, value }: HeatmapCell) =>
    `${LETTERS[row]} then ${LETTERS[col]}: ${timesText(value)}, ${percentOf(value, total)} percent of ${total} ${unit}.`;

  const onFocus = (cell: HeatmapCell, source: HeatmapSource) => {
    setReadout({
      text: `${LETTERS[cell.row]}${LETTERS[cell.col]}: ${timesText(cell.value)}, ${percentOf(cell.value, total)} percent of ${total} ${unit}.`,
      live: source === "keyboard",
      model,
      view,
    });
  };

  // Only a readout made for this text and this view is shown. Any other is ignored, so no stale count is read out.
  const current =
    readout !== null && readout.model === model && readout.view === view
      ? readout
      : null;
  const shownReadout =
    total === 0 ? NO_PAIRS_READOUT : (current?.text ?? IDLE_READOUT);
  const live = total > 0 && current !== null && current.live;

  return (
    <div className="lab-heatmap">
      <p className="label-muted">
        Rows are the first letter of a pair, columns the second. Cells that
        stand out more from the background are more common. Spaces and
        punctuation are removed first, so a pair can span a word break.
      </p>

      <ViewToggle
        label="Read pairs as"
        options={PAIR_VIEWS}
        value={view}
        onChange={chooseView}
      />

      <div
        ref={box}
        className={
          isBlocks
            ? "lab-heatmap__box lab-heatmap__box--blocks"
            : "lab-heatmap__box"
        }
      >
        <Heatmap26
          values={counts}
          labels={LETTERS}
          ariaLabel={
            isBlocks
              ? `Block counts: first letter by second letter, blocks cut from letter ${blockStart + 1}`
              : "Digram counts: first letter by second letter"
          }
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

      <ViewReadouts view={view} stats={stats} />

      {scrollCue ? (
        <p className="label-muted">Scroll to see all letters.</p>
      ) : null}

      <ValuesDisclosure label="Show all counts as a table" narrow={false}>
        <div className="leak-table-wrap lab-heatmap__table-wrap">
          <table className="leak-table leak-table--compact lab-heatmap__table mono">
            <caption className="leak-sr-only">
              {isBlocks
                ? `Block counts for every pair of letters, blocks cut from letter ${blockStart + 1}`
                : "Digram counts for every pair of letters"}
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
                      {counts[row]?.[col] ?? 0}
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

// The readouts under the grid for the chosen view. They come from measureStatistics, so they match the
// identification section's figures for the same text.
function ViewReadouts({
  view,
  stats,
}: {
  view: PairView;
  stats: Measurements;
}) {
  if (view === "blocks-from-2") {
    return (
      <div className="lab-heatmap__views" data-testid="heatmap-view-readout">
        <p className="lab-view-readout">
          {statLine(
            stats.blk2o,
            4,
            (figure) => `Chance that two blocks match: ${figure}.`,
          )}
        </p>
        <p className="lab-view-readout">
          Double letters are measured only for blocks from letter 1.
        </p>
      </div>
    );
  }
  if (view === "blocks-from-1") {
    return (
      <div className="lab-heatmap__views" data-testid="heatmap-view-readout">
        <p className="lab-view-readout">
          {statLine(
            stats.blk2e,
            4,
            (figure) => `Chance that two blocks match: ${figure}.`,
          )}
        </p>
        <p className="lab-view-readout">
          {statLine(
            stats.dbl2e,
            4,
            (figure) =>
              `Share of blocks that are double letters: ${figure}. The marked diagonal holds these blocks.`,
          )}
        </p>
      </div>
    );
  }
  return (
    <div className="lab-heatmap__views" data-testid="heatmap-view-readout">
      <p className="lab-view-readout">
        {statLine(
          stats.digPer,
          3,
          (figure) =>
            `Mean pair score: ${figure}. English reference: ${englishReference.meanPairScore.toFixed(3)}, measured on Moby-Dick, the book the pair table comes from. Closer to the reference is closer to English.`,
        )}
      </p>
    </div>
  );
}
