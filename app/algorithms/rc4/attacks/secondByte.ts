// Counts the second byte of many ciphertexts of one message, each under its own random key. The second keystream byte
// is 0 about twice as often as it should be, so the most common ciphertext byte is the message byte itself. With a
// message of zeros the counts are those of the keystream.
import type { AttackRun } from "../../../attacks/types";
import { countSecondBytes, rc4Xor } from "../../../engine/rc4";
import { RC4_KEY_BYTES } from "../examples";

export interface SecondByteParams {
  message: readonly number[];
  // How many random keys to use.
  total: number;
}

export interface CountFrame {
  // Keys counted so far.
  keys: number;
  // How often each value was the second ciphertext byte.
  counts: number[];
}

export interface SecondByteResult {
  // The counts as they grew, at even steps. The last frame is the whole run.
  frames: CountFrame[];
  // The start of the first ciphertexts, as an attacker sees them.
  samples: number[][];
}

// Keys between two yields, far below a millisecond of work.
const BATCH = 256;
const MAX_TOTAL = 2 ** 20;
const MAX_FRAMES = 32;
// A frame with fewer keys would mostly show noise.
const MIN_FRAME_KEYS = 1024;
const SAMPLES = 4;
const SAMPLE_BYTES = 8;

// The single most common value, or null when two share the top count.
export function topValue(counts: readonly number[]): number | null {
  const top = Math.max(...counts);
  const first = counts.indexOf(top);
  return counts.lastIndexOf(top) === first ? first : null;
}

export function* secondByteRun(
  { message, total }: SecondByteParams,
  random: (length: number) => Uint8Array,
): AttackRun<SecondByteResult> {
  const second = message[1];
  if (
    second === undefined ||
    message.some((byte) => !Number.isInteger(byte) || byte < 0 || byte > 255)
  ) {
    throw new RangeError("the message needs at least 2 bytes");
  }
  if (!Number.isInteger(total) || total < 1 || total > MAX_TOTAL) {
    throw new RangeError(`the number of keys must be from 1 to ${MAX_TOTAL}`);
  }
  const start = Uint8Array.from(message.slice(0, SAMPLE_BYTES));
  const stream = new Array<number>(256).fill(0);
  const frames: CountFrame[] = [];
  const samples: number[][] = [];
  const frameKeys = Math.max(MIN_FRAME_KEYS, Math.ceil(total / MAX_FRAMES));
  let done = 0;
  while (done < total) {
    const batch = Math.min(BATCH, total - done);
    const keys = random(batch * RC4_KEY_BYTES);
    for (let n = samples.length; n < Math.min(SAMPLES, batch); n += 1) {
      const key = keys.slice(n * RC4_KEY_BYTES, (n + 1) * RC4_KEY_BYTES);
      samples.push([...rc4Xor(key, start)]);
    }
    countSecondBytes(keys, RC4_KEY_BYTES, stream);
    done += batch;
    if (done % frameKeys === 0 || done === total) {
      // XOR with a fixed byte only moves each count to another value.
      frames.push({
        keys: done,
        counts: stream.map((_, value) => stream[value ^ second] ?? 0),
      });
    }
    yield {
      done,
      total,
      label: "Encrypting under random keys",
      snapshot: null,
    };
  }
  return { frames, samples };
}
