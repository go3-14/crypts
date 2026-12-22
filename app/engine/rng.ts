// Seeded deterministic generator. The same seed always gives the same sequence, so the same
// input gives the same attack run. Key generation is not part of this module.

// splitmix32: a small mixing step used only to turn the seed into four starting words.
function splitmix32(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x9e3779b9) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 16), 0x21f0aaad);
    t = Math.imul(t ^ (t >>> 15), 0x735a2d97);
    return (t ^ (t >>> 15)) >>> 0;
  };
}

/**
 * Returns a generator of values in the range 0 (inclusive) to 1 (exclusive).
 * Different seeds give different sequences in the first ten values.
 */
export function seededRandom(seed: number): () => number {
  const mix = splitmix32(seed >>> 0);
  let a = mix();
  let b = mix();
  let c = mix();
  let d = mix();
  return () => {
    const t = ((a + b) | 0) + d;
    d = (d + 1) | 0;
    a = b ^ (b >>> 9);
    b = (c + (c << 3)) | 0;
    c = (c << 21) | (c >>> 11);
    c = (c + t) | 0;
    return (t >>> 0) / 4294967296;
  };
}
