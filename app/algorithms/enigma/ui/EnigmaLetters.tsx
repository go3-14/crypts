// Next letter and Previous letter (secondary buttons). They move the player by whole letters, so a learner can
// skip the sub-steps of one letter. They read the player's index, so they must render inside the player.
import { usePlayer } from "../../../ui/player/PlayerProvider";

// The number of letters started at or before the index. 0 before the first letter.
export function letterAt(starts: readonly number[], index: number): number {
  let count = 0;
  for (const start of starts) {
    if (start <= index) count++;
  }
  return count;
}

// The index Previous letter goes to: the start of the letter before the current one, or the start of the current
// letter when the player is past its start.
export function previousStart(
  starts: readonly number[],
  index: number,
): number {
  const letter = letterAt(starts, index);
  if (letter === 0) return 0;
  const current = starts[letter - 1] ?? 0;
  if (index > current) return current;
  if (letter === 1) return 0;
  return starts[letter - 2] ?? 0;
}

export function LetterButtons({ starts }: { starts: readonly number[] }) {
  const index = usePlayer((state) => state.index);
  const dispatch = usePlayer((state) => state.dispatch);
  const letter = letterAt(starts, index);
  return (
    <div className="enigma-letters">
      <button
        type="button"
        className="attack-btn attack-btn--secondary"
        disabled={letter >= starts.length}
        onClick={() => {
          const next = starts[letter];
          if (next !== undefined) dispatch({ type: "jump", index: next });
        }}
      >
        Next letter
      </button>
      <button
        type="button"
        className="attack-btn attack-btn--secondary"
        disabled={letter === 0}
        onClick={() =>
          dispatch({ type: "jump", index: previousStart(starts, index) })
        }
      >
        Previous letter
      </button>
    </div>
  );
}
