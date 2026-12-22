// Kasiski examination: repeated letter sequences, their distances and their factors.
// Pure functions, no DOM. Input is treated as letters only (ASCII A to Z).

export type Repeat = {
  sequence: string;
  length: number;
  // Start index of every occurrence, in the letters-only string, ascending.
  positions: number[];
  // Differences between consecutive start indexes.
  distances: number[];
  // Integers from 2 to 20 that divide every distance.
  factors: number[];
};

export type RepeatOptions = { minLength: number; maxRows: number };

const DEFAULT_OPTIONS: RepeatOptions = { minLength: 3, maxRows: 10 };
const MAX_FACTOR = 20;

function lettersOnly(text: string): string {
  let out = "";
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i);
    if (code >= 65 && code <= 90) {
      out += text[i];
    }
  }
  return out;
}

function factorsOf(distances: number[]): number[] {
  const factors: number[] = [];
  for (let f = 2; f <= MAX_FACTOR; f++) {
    if (distances.every((d) => d % f === 0)) {
      factors.push(f);
    }
  }
  return factors;
}

// Repeats of at least options.minLength letters, each distinct sequence reported once.
// A repeat that is contained in a longer reported repeat is dropped. Results are sorted by
// sequence length (longest first), then by the first distance (smallest first), and cut to maxRows.
export function repeatedSequences(
  letters: string,
  options: RepeatOptions = DEFAULT_OPTIONS,
): Repeat[] {
  const text = lettersOnly(letters);
  const seedLength = Math.max(1, options.minLength);
  const seeds = new Map<string, number[]>();
  for (let i = 0; i + seedLength <= text.length; i++) {
    const seed = text.slice(i, i + seedLength);
    const list = seeds.get(seed);
    if (list) {
      list.push(i);
    } else {
      seeds.set(seed, [i]);
    }
  }

  const found = new Map<string, number[]>();
  for (const [seed, starts] of seeds) {
    if (starts.length < 2) {
      continue;
    }
    // Extend to the right while every occurrence has a following letter and they all agree.
    let length = seedLength;
    for (;;) {
      const next = starts.map((p) => text[p + length]);
      const first = next[0];
      if (first === undefined || next.some((c) => c !== first)) {
        break;
      }
      length += 1;
    }
    const sequence = text.slice(starts[0] ?? 0, (starts[0] ?? 0) + length);
    if (!sequence.startsWith(seed)) {
      continue;
    }
    if (!found.has(sequence)) {
      found.set(sequence, starts);
    }
  }

  const sequences = [...found.keys()];
  const maximal = sequences.filter(
    (s) =>
      !sequences.some((other) => other.length > s.length && other.includes(s)),
  );

  const repeats: Repeat[] = maximal.map((sequence) => {
    const positions = found.get(sequence) ?? [];
    const distances: number[] = [];
    for (let i = 1; i < positions.length; i++) {
      distances.push((positions[i] ?? 0) - (positions[i - 1] ?? 0));
    }
    return {
      sequence,
      length: sequence.length,
      positions,
      distances,
      factors: factorsOf(distances),
    };
  });

  repeats.sort((a, b) => {
    if (b.length !== a.length) {
      return b.length - a.length;
    }
    return (a.distances[0] ?? Infinity) - (b.distances[0] ?? Infinity);
  });

  return repeats.slice(0, Math.max(0, options.maxRows));
}
