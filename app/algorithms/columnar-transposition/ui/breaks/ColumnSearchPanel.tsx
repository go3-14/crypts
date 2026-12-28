// The width and order search panel of How it breaks (UI-SPEC section 6, Search). It runs the product's search
// (registry key columnar-transposition/column-anagramming) through the shared runner, shows the reliability for the
// length without naming the hidden width, ranks the widths, checks the top width against the practice keyword, and
// replays the best climbed restart. The practice keyword is shown only after a matching check.
import { useEffect, useMemo, useState } from "react";
import {
  AttackRunner,
  type AttackMode,
} from "../../../../ui/attacks/AttackRunner";
import { DemoAnchor } from "../../../../ui/attacks/AttackMap";
import { ReliabilityNote } from "../../../../ui/attacks/ReliabilityNote";
import {
  RankedTable,
  type RankedCandidate,
} from "../../../../ui/attacks/RankedTable";
import {
  ReplayPanel,
  type ReplayUnit,
} from "../../../../ui/attacks/ReplayPanel";
import { useAttack, type AttackState } from "../../../../workers/useAttack";
import {
  columnarDecrypt,
  columnarOrderFromKeyword,
} from "../../../../engine/columnar";
import { lettersOf } from "../../../../engine/vigenere";
import {
  COLUMNAR_CLIMB_RESTARTS,
  columnMove,
  columnSwap,
  keywordForOrder,
  type BestRestart,
  type ColumnarAnagramResult,
  type WidthEntry,
} from "../../attacks/anagramSearch";
import { columnarReliabilityCopy } from "../../reliability";
import quadgramMeta from "../../../../analysis/data/english-quadgrams.meta.json";
import "./ColumnSearchPanel.css";

// The job's name in the registry, and the seed every run uses, so a run on the same text gives the same result.
const ATTACK = "columnar-transposition/column-anagramming";
const SEARCH_SEED = 2026;
const SHOWN_ROWS = 10;
const PREVIEW_LETTERS = 32;
const TABLE_URL = new URL(
  "../../../../analysis/data/english-quadgrams.q8",
  import.meta.url,
).href;

const MODE_ID = "width-and-order";
const MODES: readonly AttackMode[] = [
  { id: MODE_ID, label: "Widths 2 to 12", controls: null },
];
const REPLAY_UNIT: ReplayUnit = { one: "move", many: "moves" };
const INTRO =
  "The search tries every width from 2 to 12. Up to the widest width that is quick to try in full (the planner sets it; the research used 8), it tries every order. Above that width it climbs with 30 restarts. Each climb step moves one column to any place and swaps two columns, so it is not limited to swaps.";
const LIMITS =
  "The search does not always find the order, even when the width is known. The reliability note gives both rates for the length you are testing.";
const SCORE_NOTE =
  "The quadgram score of the decrypted text. Higher reads more like English. Scores compare readings of the same text only.";
const RUNNER_COPY = {
  progressLabel: "Trying widths and orders",
  resultNoun: "widths and orders",
  emptyHeading: "No search run yet. Press Run to start.",
  emptyBody: "",
};
const RANKED_COPY = {
  keyColumn: "Order",
  matchedLabel: "Matches the practice key",
  noMatchText: () => "",
};

// The shared table, fetched once per page. A failed load is forgotten, so the next Run tries again.
let tableLoad: Promise<Uint8Array> | null = null;
function loadTable(): Promise<Uint8Array> {
  if (tableLoad === null) {
    tableLoad = fetch(TABLE_URL)
      .then((response) => {
        if (!response.ok) {
          throw new Error(`the table request returned ${response.status}`);
        }
        return response.arrayBuffer();
      })
      .then((buffer) => new Uint8Array(buffer))
      .catch((error: unknown) => {
        tableLoad = null;
        throw error;
      });
  }
  return tableLoad;
}

// The key numbers of an order, one per column in column order, as the grid under the columns shows them.
export function keyNumbersOf(order: readonly number[]): string {
  const numbers = new Array<number>(order.length).fill(0);
  order.forEach((column, place) => {
    numbers[column] = place + 1;
  });
  return numbers.join(" ");
}

function sameOrder(a: readonly number[], b: readonly number[]): boolean {
  return a.length === b.length && a.every((value, index) => value === b[index]);
}

// The climbed entry with the highest score. Its best restart is the replay. Null when no width was climbed.
export function replayOf(entries: readonly WidthEntry[]): BestRestart | null {
  let best: WidthEntry | null = null;
  for (const entry of entries) {
    if (entry.replay === null) continue;
    if (best === null || entry.score > best.score) best = entry;
  }
  return best?.replay ?? null;
}

function resultOf(state: AttackState): ColumnarAnagramResult | null {
  return state.status === "done"
    ? (state.result as ColumnarAnagramResult | null)
    : null;
}

export interface ColumnSearchPanelProps {
  // The ciphertext the learner breaks. Its letters are what the search reads.
  ciphertext: string;
  // The hidden practice keyword. Its length is the practice width. It is used for the check only and is shown only
  // after a matching check.
  practiceKeyword: string;
}

export function ColumnSearchPanel({
  ciphertext,
  practiceKeyword,
}: ColumnSearchPanelProps) {
  const attack = useAttack();
  const { preload, start, cancel, state } = attack;
  const [check, setCheck] = useState<"none" | "match" | "miss">("none");
  const [tableFailed, setTableFailed] = useState(false);

  const letters = useMemo(() => lettersOf(ciphertext).length, [ciphertext]);
  const practiceOrder = useMemo(
    () => columnarOrderFromKeyword(practiceKeyword),
    [practiceKeyword],
  );
  const reliability = useMemo(
    () => columnarReliabilityCopy(letters),
    [letters],
  );

  // The worker and the table are made before Run is pressed, in an effect and never in render.
  useEffect(() => {
    preload();
    loadTable().catch(() => setTableFailed(true));
  }, [preload]);

  // A new run or a new text clears an earlier check.
  useEffect(() => {
    if (state.status === "running" || state.status === "idle") {
      setCheck("none");
    }
  }, [state.status]);

  const result = resultOf(state);
  const entries = result?.entries ?? [];
  const rows: RankedCandidate[] = entries
    .slice(0, SHOWN_ROWS)
    .map((entry, index) => ({
      rank: index + 1,
      key: keyNumbersOf(entry.order),
      score: entry.score,
      preview: entry.preview.slice(0, PREVIEW_LETTERS),
    }));
  const widthByRank = new Map(
    entries
      .slice(0, SHOWN_ROWS)
      .map((entry, index) => [index + 1, entry.width]),
  );
  const top = result?.top ?? null;
  const replay = useMemo(() => replayOf(entries), [entries]);

  function run(): void {
    loadTable()
      .then((binary) => {
        setTableFailed(false);
        start(ATTACK, {
          ciphertext,
          seed: SEARCH_SEED,
          binary,
          meta: quadgramMeta,
        });
      })
      .catch(() => setTableFailed(true));
  }

  function checkTop(): void {
    if (top === null) return;
    const matches =
      top.width === practiceKeyword.length &&
      sameOrder(top.order, practiceOrder);
    setCheck(matches ? "match" : "miss");
  }

  return (
    <div className="columnar-search">
      <p className="columnar-search__intro">{INTRO}</p>
      <ReliabilityNote lead={reliability.lead} body={reliability.body} />
      <DemoAnchor rowIds={["anagram-columns"]}>
        <AttackRunner
          title="Search the widths and orders"
          runLabel="Run the width and order search"
          copy={RUNNER_COPY}
          modes={MODES}
          selectedMode={MODE_ID}
          onModeChange={() => {}}
          runnable={letters > 0 && !tableFailed}
          disabledReason={
            tableFailed ? "The table could not be loaded. Try again." : null
          }
          state={state}
          progressUnit="orders tried"
          topResult={rows[0]?.key ?? null}
          onRun={run}
          onCancel={cancel}
          resultCount={result === null ? null : rows.length}
          renderResult={() =>
            result === null ? null : (
              <>
                <RankedTable
                  candidates={rows}
                  matchedRank={null}
                  closestRank={null}
                  closestCorrect={null}
                  keyLength={0}
                  copy={RANKED_COPY}
                  scoreNote={SCORE_NOTE}
                  direction="higher"
                  sourceColumn={{
                    label: "Width",
                    value: (candidate) =>
                      String(widthByRank.get(candidate.rank) ?? ""),
                  }}
                  practiceKeyRow={
                    check === "match" ? { rank: 1, revealed: true } : undefined
                  }
                  onUseKey={() => {}}
                />
                {top !== null && (
                  <p className="columnar-search__result">
                    {`The best reading uses width ${top.width}. Its score is ${top.score.toFixed(1)}.`}
                  </p>
                )}
                <p className="columnar-search__limits">{LIMITS}</p>
                <div className="columnar-search__check">
                  <button
                    type="button"
                    className="attack-btn attack-btn--secondary"
                    disabled={top === null}
                    onClick={checkTop}
                  >
                    Check the top width
                  </button>
                  {check === "match" && (
                    <p className="columnar-search__message" role="status">
                      {`Matches the practice key. The practice keyword is ${practiceKeyword}.`}
                    </p>
                  )}
                  {check === "miss" && (
                    <p className="columnar-search__message" role="status">
                      This is not the practice key. The key stays hidden.
                    </p>
                  )}
                </div>
                {replay !== null && (
                  <ColumnReplay
                    ciphertext={ciphertext}
                    replay={replay}
                    width={
                      entries.find((entry) => entry.replay === replay)?.width ??
                      0
                    }
                  />
                )}
              </>
            )
          }
        />
      </DemoAnchor>
    </div>
  );
}

// The replay of the best restart. Step 0 is the order the restart began with; each later step is one accepted move.
function ColumnReplay({
  ciphertext,
  replay,
  width,
}: {
  ciphertext: string;
  replay: BestRestart;
  width: number;
}) {
  const orders = useMemo(() => {
    const out: number[][] = [replay.start.slice()];
    for (const move of replay.moves) {
      const previous = out[out.length - 1] ?? [];
      out.push(applyMove(previous, move));
    }
    return out;
  }, [replay]);
  const scoreAt = (index: number): number =>
    index === 0
      ? replay.startScore
      : (replay.moves[index - 1]?.score ?? replay.startScore);
  return (
    <ReplayPanel
      intro="Each accepted column move raised the score."
      notes={[
        `Width ${width}, restart ${replay.restart} of ${COLUMNAR_CLIMB_RESTARTS}.`,
      ]}
      unit={REPLAY_UNIT}
      lastIndex={replay.moves.length}
      noteAt={(index) => {
        if (index === 0) return "Start: the order the restart began with.";
        const move = replay.moves[index - 1];
        if (move === undefined) return "";
        const change =
          move.kind === "move"
            ? `Column at place ${move.from + 1} moves to place ${move.to + 1}.`
            : `Columns at places ${move.from + 1} and ${move.to + 1} swap.`;
        return `Move ${index} of ${replay.moves.length}. ${change}`;
      }}
      renderStep={(index) => {
        const order = orders[index] ?? [];
        const reading = columnarDecrypt(ciphertext, keywordForOrder(order));
        return (
          <p className="columnar-search__replay-step">
            <span className="mono">{reading.slice(0, PREVIEW_LETTERS)}</span>{" "}
            {`Score ${scoreAt(index).toFixed(1)}.`}
          </p>
        );
      }}
    />
  );
}

// The order after one recorded move, by the same functions the search used to make it.
function applyMove(
  order: readonly number[],
  move: BestRestart["moves"][number],
): number[] {
  return move.kind === "swap"
    ? columnSwap(order, move.from, move.to)
    : columnMove(order, move.from, move.to);
}
