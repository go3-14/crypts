import { useState, type ReactNode } from "react";
import {
  AttackRunner,
  type AttackMode,
} from "../../../ui/attacks/AttackRunner";
import {
  RankedTable,
  type RankedCandidate,
} from "../../../ui/attacks/RankedTable";
import { ReplaceDialog } from "../../../ui/input/ReplaceDialog";
import { useAttack, type AttackState } from "../../../workers/useAttack";
import type { AffineKey } from "../../../engine/affine";
import type { AffineBruteForceResult } from "../attacks/bruteForce";
import { AFFINE_EXAMPLE } from "../examples";

// The 312-key search and the check of a key. The search runs in the attack worker through the shared
// runner. The check compares the key in the key area with the stored key, and the stored key is shown
// only after a match or the confirmed give-up. Every search result is a candidate, never the answer.

const MODE_ID = "brute-force";
const MODES: readonly AttackMode[] = [
  { id: MODE_ID, label: "Try all 312 keys", controls: null },
];
const SCORE_NOTE =
  "Average log10 probability of each letter pair in the decrypted text. Higher (closer to 0) reads more like English. Scores compare keys for the same text only.";
const RANKED_COPY = {
  keyColumn: "Key",
  matchedLabel: "Matches the key used",
  noMatchText: () => "",
};
const RUNNER_COPY = {
  progressLabel: "Trying keys",
  resultNoun: "keys",
  emptyBody:
    "Run the search to see the best keys here. Each key is a candidate, not the answer.",
};

// The stored key the check compares with. Until the break source lands, the key is the working example's.
const STORED_KEY = { a: AFFINE_EXAMPLE.a, b: AFFINE_EXAMPLE.b };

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
  keyA,
  keyB,
  onUseKey,
}: {
  // The text the search decrypts, or null when there is none to search (see breakProblem).
  breakText: string | null;
  breakProblem: string | null;
  // The key in the key area, for the check. Null when a or b is not a whole number from 0 to 25.
  keyA: number | null;
  keyB: number | null;
  onUseKey: (key: AffineKey) => void;
}) {
  const attack = useAttack();
  const { start, cancel } = attack;
  const { state } = attack;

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
    const list = candidatesOf(current).map((candidate) => ({
      rank: candidate.rank,
      key: candidate.key,
      score: candidate.score,
      preview: candidate.preview,
    }));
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
            matchedRank={null}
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
      <PracticeKeyCheck keyA={keyA} keyB={keyB} />
    </div>
  );
}

// The check of the key in the key area, and the give-up control. Both compare with the stored key. The key
// text is rendered only after a match or after the confirmed give-up, so the page does not show it earlier.
function PracticeKeyCheck({
  keyA,
  keyB,
}: {
  keyA: number | null;
  keyB: number | null;
}) {
  const [checked, setChecked] = useState<"none" | "match" | "mismatch">("none");
  const [revealedBy, setRevealedBy] = useState<"check" | "give-up" | null>(
    null,
  );
  const [dialogOpen, setDialogOpen] = useState(false);

  const storedText = `${STORED_KEY.a} and ${STORED_KEY.b}`;

  return (
    <div className="affine-check">
      <div className="affine-check__row">
        <button
          type="button"
          className="affine-check__button"
          onClick={() => {
            const match = keyA === STORED_KEY.a && keyB === STORED_KEY.b;
            setChecked(match ? "match" : "mismatch");
            if (match) setRevealedBy("check");
          }}
        >
          Check this key
        </button>
      </div>
      {checked === "match" && (
        <p className="affine-check__message" role="status">
          {`This is the practice key. Its a and b are ${storedText}. The key is revealed.`}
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
          className="affine-check__give-up"
          onClick={() => setDialogOpen(true)}
        >
          Give up and show the practice key
        </button>
      </div>
      {revealedBy === "give-up" && (
        <p className="affine-check__message" role="status">
          {`The practice key is a = ${STORED_KEY.a}, b = ${STORED_KEY.b}. It is shown only after the confirmation.`}
        </p>
      )}
      <ReplaceDialog
        open={dialogOpen}
        title="Show the practice key?"
        body="This ends the break for this text."
        confirmLabel="Show the key"
        cancelLabel="Keep trying"
        onConfirm={() => {
          setDialogOpen(false);
          setRevealedBy("give-up");
        }}
        onCancel={() => setDialogOpen(false)}
      />
    </div>
  );
}
