// Pure step, line, jump, playback and speed state for the shared step player.
// No React and no DOM: the store and the timer live in app/ui/player.

export const SPEED_PRESETS = [0.5, 1, 2, 4] as const;

// Milliseconds per step at each preset. Keys are the speed values in SPEED_PRESETS.
export const INTERVAL_MS: Readonly<Record<number, number>> = {
  0.5: 1600,
  1: 800,
  2: 400,
  4: 200,
};

export interface PlayerState {
  index: number;
  playing: boolean;
  speedIndex: number;
}

export type PlayerAction =
  | { type: "step"; delta: number }
  | { type: "line"; delta: number }
  | { type: "jump"; index: number }
  | { type: "home" }
  | { type: "end" }
  | { type: "toggle" }
  | { type: "pause" }
  | { type: "faster" }
  | { type: "slower" }
  | { type: "speed"; speedIndex: number }
  // Sent by the playback timer. Advances one step and keeps playing, unlike a
  // manual step, which pauses. It still stops at lastIndex.
  | { type: "tick" };

const DEFAULT_SPEED_INDEX = 1;
const MAX_SPEED_INDEX = SPEED_PRESETS.length - 1;

export function initialPlayerState(): PlayerState {
  return { index: 0, playing: false, speedIndex: DEFAULT_SPEED_INDEX };
}

// The highest reachable index. A text with no characters still has step 0.
function topOf(lastIndex: number): number {
  return Math.max(lastIndex, 0);
}

function clampIndex(index: number, lastIndex: number): number {
  return Math.min(Math.max(index, 0), topOf(lastIndex));
}

function clampSpeed(speedIndex: number): number {
  return Math.min(Math.max(speedIndex, 0), MAX_SPEED_INDEX);
}

// The step a Shift+arrow jump lands on in a trace with segments (the AES rounds, or the round keys).
// starts are the distinct segment starts in ascending order. Forward goes to the next start after the
// index, and stays put at the last segment. Back goes to the start of the previous segment, or to the
// start of the current one when there is none (so the first segment's start is 0), and stays put there.
export function segmentJump(
  index: number,
  starts: readonly number[],
  delta: number,
): number {
  if (starts.length === 0) {
    return index;
  }
  if (delta > 0) {
    return starts.find((start) => start > index) ?? index;
  }
  let current = starts[0] ?? 0;
  for (const start of starts) {
    if (start <= index) current = start;
  }
  let previous: number | undefined;
  for (const start of starts) {
    if (start < current) previous = start;
  }
  return previous ?? current;
}

export function reduce(
  state: PlayerState,
  action: PlayerAction,
  lastIndex: number,
  lineSize: number,
  segmentStarts: readonly number[] | null = null,
): PlayerState {
  switch (action.type) {
    case "step": {
      const index = clampIndex(state.index + action.delta, lastIndex);
      return { index, playing: false, speedIndex: state.speedIndex };
    }
    case "line": {
      // A player that moves by segment (the AES rounds and round keys) jumps to the next or previous
      // segment. Any other player moves by lineSize characters (the Vigenere line).
      if (segmentStarts !== null && segmentStarts.length > 0) {
        return {
          index: clampIndex(
            segmentJump(state.index, segmentStarts, action.delta),
            lastIndex,
          ),
          playing: false,
          speedIndex: state.speedIndex,
        };
      }
      const index = clampIndex(
        state.index + action.delta * lineSize,
        lastIndex,
      );
      return { index, playing: false, speedIndex: state.speedIndex };
    }
    case "jump":
      return {
        index: clampIndex(action.index, lastIndex),
        playing: false,
        speedIndex: state.speedIndex,
      };
    case "home":
      return { index: 0, playing: false, speedIndex: state.speedIndex };
    case "end":
      return {
        index: topOf(lastIndex),
        playing: false,
        speedIndex: state.speedIndex,
      };
    case "toggle": {
      if (state.playing) {
        return { ...state, playing: false };
      }
      // At the last step, play again from the start.
      if (state.index >= topOf(lastIndex)) {
        return { index: 0, playing: true, speedIndex: state.speedIndex };
      }
      return { ...state, playing: true };
    }
    case "pause":
      return { ...state, playing: false };
    case "faster":
      return { ...state, speedIndex: clampSpeed(state.speedIndex + 1) };
    case "slower":
      return { ...state, speedIndex: clampSpeed(state.speedIndex - 1) };
    case "speed":
      return { ...state, speedIndex: clampSpeed(action.speedIndex) };
    case "tick": {
      const index = clampIndex(state.index + 1, lastIndex);
      return {
        index,
        playing: state.playing && index < topOf(lastIndex),
        speedIndex: state.speedIndex,
      };
    }
  }
}
