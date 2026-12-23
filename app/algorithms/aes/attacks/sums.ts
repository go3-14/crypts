// The balanced sums behind the square attack (UI spec, Why the sums balance). The page block is
// fixed except byte 0, which takes all 256 values. Each state byte is XORed over the 256 results.
// The sums come from real encryptions with the engine, never from a table typed into the page.
import { encryptStates } from "../../../engine/aes";

const BLOCK_BYTES = 16;
const VALUES = 256;
// The balanced sums are shown for the states after one, two and three full rounds.
const FIRST_ROUND = 1;
const LAST_ROUND = 3;

export interface SumsResult {
  /** The XOR over the 256 values of each state byte after the round's AddRoundKey, column-major. */
  sums: number[];
  /** How many of the 16 sums are 00. */
  zeroCount: number;
}

// The state after the AddRoundKey of one round. Round 0 is not used here, and the last round has its
// own step id, so the round must be 1 to 3 for this lookup.
function afterAddRoundKey(
  steps: readonly { id: string; round: number; after: Uint8Array }[],
  round: number,
): Uint8Array {
  const step = steps.find(
    (candidate) => candidate.id === "ark" && candidate.round === round,
  );
  if (step === undefined) {
    throw new RangeError(`no AddRoundKey step for round ${round}`);
  }
  return step.after;
}

/**
 * The XOR sums of the state after `round`, for the page block with byte 0 taking all 256 values.
 * Only rounds 1 to 3 are accepted: the balanced sum is the property the square attack uses, and
 * this function does not claim anything about a later round.
 */
export function sumsForRound(
  keyBytes: Uint8Array,
  block: Uint8Array,
  round: number,
): SumsResult {
  if (!Number.isInteger(round) || round < FIRST_ROUND || round > LAST_ROUND) {
    throw new RangeError(
      `the balanced sums are shown for rounds ${FIRST_ROUND} to ${LAST_ROUND}, not ${round}`,
    );
  }
  if (block.length !== BLOCK_BYTES) {
    throw new RangeError(`the block must be 16 bytes, found ${block.length}`);
  }
  const sums: number[] = new Array<number>(BLOCK_BYTES).fill(0);
  const probe = block.slice();
  for (let value = 0; value < VALUES; value++) {
    probe[0] = value;
    const state = afterAddRoundKey(encryptStates(keyBytes, probe).steps, round);
    for (let byte = 0; byte < BLOCK_BYTES; byte++) {
      sums[byte] = (sums[byte] ?? 0) ^ (state[byte] ?? 0);
    }
  }
  return {
    sums,
    zeroCount: sums.filter((sum) => sum === 0).length,
  };
}
