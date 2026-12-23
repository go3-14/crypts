// The balanced sums behind the square attack (UI spec, Why the sums balance). The page block is
// fixed except byte 0, which takes all 256 values. Each state byte is XORed over the 256 results, and
// each byte is classed by the values it takes over the 256 blocks. The sums come from real encryptions
// with the engine, never from a table typed into the page.
import { encryptStates } from "../../../engine/aes";

const BLOCK_BYTES = 16;
const VALUES = 256;
// The balanced sums are shown for the states after one to four full rounds.
const FIRST_ROUND = 1;
const LAST_ROUND = 4;

/**
 * What one state byte does over the 256 blocks. "same": one value, which repeats 256 times.
 * "all-256": every value once. "mixed": neither, which is what the later rounds produce.
 */
export type ByteClass = "same" | "all-256" | "mixed";

export interface SumsResult {
  /** The XOR over the 256 values of each state byte after the round's AddRoundKey, column-major. */
  sums: number[];
  /** How many of the 16 sums are 00. */
  zeroCount: number;
  /** The class of each state byte over the 256 blocks, column-major. */
  classes: ByteClass[];
}

// The state after the AddRoundKey of one round. The round must be FIRST_ROUND to LAST_ROUND.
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

function classOf(distinct: number): ByteClass {
  if (distinct === 1) return "same";
  if (distinct === VALUES) return "all-256";
  return "mixed";
}

/**
 * The XOR sums of the state after `round`, for the page block with byte 0 taking all 256 values, and
 * the class of each byte. Only rounds 1 to 4 are accepted. The sums are 00 after rounds 1 to 3 for any
 * key and block. After round 4 they are not 00 in general, which is why the attack stops at four rounds.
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
  const seen: Set<number>[] = Array.from(
    { length: BLOCK_BYTES },
    () => new Set<number>(),
  );
  const probe = block.slice();
  for (let value = 0; value < VALUES; value++) {
    probe[0] = value;
    const state = afterAddRoundKey(encryptStates(keyBytes, probe).steps, round);
    for (let byte = 0; byte < BLOCK_BYTES; byte++) {
      const current = state[byte] ?? 0;
      sums[byte] = (sums[byte] ?? 0) ^ current;
      seen[byte]?.add(current);
    }
  }
  const classes = seen.map((values) => classOf(values.size));
  return {
    sums,
    zeroCount: sums.filter((sum) => sum === 0).length,
    classes,
  };
}
