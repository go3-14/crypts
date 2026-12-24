import { useEffect, useState, type ReactNode } from "react";
import {
  AttackRunner,
  type AttackMode,
} from "../../../ui/attacks/AttackRunner";
import { DemoAnchor } from "../../../ui/attacks/AttackMap";
import { ReliabilityNote } from "../../../ui/attacks/ReliabilityNote";
import {
  RankedTable,
  type RankedCandidate,
} from "../../../ui/attacks/RankedTable";
import { ReplaceDialog } from "../../../ui/input/ReplaceDialog";
import { useAttack, type AttackState } from "../../../workers/useAttack";
import type { AffineKey } from "../../../engine/affine";
import type { AffineBruteForceResult } from "../attacks/bruteForce";
import type { AffineReliabilityCopy } from "../reliability";

// The 312-key search and the check of a key. The search runs in the attack worker through the shared
// runner. The check compares the key in the key area with the practice key, and the practice key is shown
// only after a match or the confirmed give-up. Every search result is a candidate, never the answer.

const MODE_ID = "brute-force";
const MODES: readonly AttackMode[] = [
  { id: MODE_ID, label: "Try all 312 keys", controls: null },
];
const SCORE_NOTE =
  "Average natural log probability of each letter pair in the decrypted text. Higher (closer to 0) reads more like English. Scores compare keys for the same text only.";
const RANKED_COPY = {
  keyColumn: "Key",
  matchedLabel: "Matches the key used",
  noMatchText: () => "",
};
const RUNNER_COPY = {
  progressLabel: "Trying keys",
  resultNoun: "of 312 keys",
  emptyBody:
    "Run the search to see the best keys here. Each key is a candidate, not the answer.",
};

type SearchCandidate = {
  rank: number;
  key: string;
  a: number;
  b: number;
  score: number;
  preview: string;
};

// The key text the table shows, "a = 5, b = 8", read back into numbers for the key area.
function parseKey(text: string): AffineKey | null {
  const match = /^a = (\d+), b = (\d+)$/.exec(text);
  if (match === null) return null;
  return { a: Number(match[1]), b: Number(match[2]) };
}

function candidatesOf(state: AttackState): SearchCandidate[] {
  if (state.status === "done") {
    const result = state.result as AffineBruteForceResult | null;
    return result?.candidates ?? [];
  }
  if (state.status === "cancelled") {
    const snapshot = state.progress?.snapshot as
      SearchCandidate[] | null | undefined;
    return (snapshot ?? []).map((entry, index) => ({
      rank: index + 1,
      key: entry.key,
      a: entry.a,
      b: entry.b,
      score: entry.score,
      preview: entry.preview,
    }));
  }
  return [];
}

export function KeySearch({
  breakText,
  breakProblem,
  reliability,
  keyA,
  keyB,
  matchedKey,
  practiceKey,
  onUseKey,
}: {
  // The text the search decrypts, or null when there is none to search (see breakProblem).
  breakText: string | null;
  breakProblem: string | null;
  // The reliability note for the break text's letter count. It sits above the section and never blocks
  // the search (CONTEXT D-10).
  reliability: AffineReliabilityCopy;
  // The key in the key area, for the check. Null when a or b is not a whole number from 0 to 25.
  keyA: number | null;
  keyB: number | null;
  // The key the break text was made with, when the learner knows it (their own Encrypt output). The row
  // with this key is marked "Matches the key used". Null otherwise.
  matchedKey: AffineKey | null;
  // The hidden key of the practice ciphertext. Null when the break reads the learner's own text, and then
  // there is no check and no give-up control.
  practiceKey: AffineKey | null;
  onUseKey: (key: AffineKey) => void;
}) {
  const attack = useAttack();
  const { preload, start, cancel } = attack;
  const { state } = attack;

  // Creates the worker before Run is pressed (D-22), in an effect and never in render.
  useEffect(() => {
    preload();
  }, [preload]);

  const candidates = candidatesOf(state);
  const rows: RankedCandidate[] = candidates.map((candidate) => ({
    rank: candidate.rank,
    key: candidate.key,
    score: candidate.score,
    preview: candidate.preview,
  }));
  const finished = state.status === "done";
  const partial = state.status === "cancelled";

  function renderResult(current: AttackState): ReactNode {
    const found = candidatesOf(current);
    const list = found.map((candidate) => ({
      rank: candidate.rank,
      key: candidate.key,
      score: candidate.score,
      preview: candidate.preview,
    }));
    const matchedRank =
      matchedKey === null
        ? null
        : (found.find(
            (candidate) =>
              candidate.a === matchedKey.a && candidate.b === matchedKey.b,
          )?.rank ?? null);
    return (
      <>
        {current.status === "cancelled" && list.length > 0 && (
          <p className="attack-runner__partial-note">
            These are the best keys tried before the run stopped. The true key
            may not be among them.
          </p>
        )}
        {list.length > 0 && (
          <RankedTable
            candidates={list}
            matchedRank={matchedRank}
            closestRank={null}
            closestCorrect={null}
            keyLength={0}
            copy={RANKED_COPY}
            scoreNote={SCORE_NOTE}
            direction="higher"
            onUseKey={(key) => {
              const parsed = parseKey(key);
              if (parsed !== null) onUseKey(parsed);
            }}
          />
        )}
      </>
    );
  }

  return (
    <div className="affine-search">
      <ReliabilityNote lead={reliability.lead} body={reliability.body} />
      <h3 className="heading affine-search__heading">Try all 312 keys</h3>
      <p className="affine-search__body">
        The page tries every valid key, decrypts the break text with each one
        and ranks the results. The run is in the background, so the page stays
        responsive.
      </p>
      <p className="affine-search__note">
        Brute force is practical here because there are 312 keys. Longer keys
        make the same method far more expensive.
      </p>
      <DemoAnchor rowIds={["brute-force"]}>
        <AttackRunner
          title="Run the search"
          copy={RUNNER_COPY}
          modes={MODES}
          selectedMode={MODE_ID}
          onModeChange={() => {}}
          runnable={breakText !== null && breakProblem === null}
          disabledReason={breakProblem}
          state={state}
          progressUnit="keys tried"
          topResult={rows[0]?.key ?? null}
          onRun={() => {
            if (breakText === null) return;
            start("affine/brute-force", { ciphertext: breakText });
          }}
          onCancel={cancel}
          renderResult={renderResult}
          resultCount={finished || partial ? rows.length : null}
        />
      </DemoAnchor>
      {practiceKey !== null && (
        <PracticeKeyCheck keyA={keyA} keyB={keyB} practiceKey={practiceKey} />
      )}
    </div>
  );
}

// The check of the key in the key area, and the give-up control. Both compare with the practice key. The key
// is rendered only after a match or after the confirmed give-up, so the page does not show it earlier.
function PracticeKeyCheck({
  keyA,
  keyB,
  practiceKey,
}: {
  keyA: number | null;
  keyB: number | null;
  practiceKey: AffineKey;
}) {
  const [checked, setChecked] = useState<"none" | "match" | "mismatch">("none");
  const [givenUp, setGivenUp] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);

  return (
    <div className="affine-check">
      <div className="affine-check__row">
        <button
          type="button"
          className="attack-btn attack-btn--secondary affine-check__button"
          onClick={() => {
            const match = keyA === practiceKey.a && keyB === practiceKey.b;
            setChecked(match ? "match" : "mismatch");
          }}
        >
          Check this key
        </button>
      </div>
      {checked === "match" && (
        <p className="affine-check__message" role="status">
          {`This is the practice key. Its a and b are ${practiceKey.a} and ${practiceKey.b}.`}
        </p>
      )}
      {checked === "mismatch" && (
        <p className="affine-check__message" role="status">
          This is not the practice key. Try another key, or run all 312 keys.
        </p>
      )}
      <div className="affine-check__row affine-check__row--give-up">
        <button
          type="button"
          className="attack-btn attack-btn--secondary affine-check__give-up"
          onClick={() => setDialogOpen(true)}
        >
          Give up and show the practice key
        </button>
      </div>
      {givenUp && (
        <p className="affine-check__message" role="status">
          {`The practice key is a = ${practiceKey.a}, b = ${practiceKey.b}.`}
        </p>
      )}
      <ReplaceDialog
        open={dialogOpen}
        title="Show the practice key?"
        body="The key will be shown, so this text is no longer a puzzle."
        confirmLabel="Show the key"
        cancelLabel="Keep trying"
        onConfirm={() => {
          setDialogOpen(false);
          setGivenUp(true);
        }}
        onCancel={() => setDialogOpen(false)}
      />
    </div>
  );
}
