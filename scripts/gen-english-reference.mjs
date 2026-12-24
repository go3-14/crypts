// Builds app/analysis/data/english-reference.json from two local copies of Project Gutenberg texts
// (Moby-Dick, eBook 2701, and Pride and Prejudice, eBook 1342) and a seeded uniform random text.
// Node built-ins only.
//
// The committed JSON is formatted with prettier after this script runs (npm run format:check).
// Usage: node scripts/gen-english-reference.mjs <moby.txt> <pride.txt> <out.json> <retrieved-date>
//
// The source texts are read from the paths given on the command line. They are never copied into
// the repository. For each text the letters between the *** START and *** END markers are reduced
// to one stream of ASCII letters, uppercased (the same rule as scripts/gen-bigram-table.mjs). The
// script then measures, per text:
//   - the letter count n
//   - the Shannon entropy of the letter distribution, in bits per letter
//   - the unbiased index of coincidence, sum of c (c - 1) over n (n - 1)
//   - the autocorrelation at displacement k for k = 1 to 20: the fraction of positions i with
//     x[i] = x[i + k], over n - k positions
// The random reference has the same letter count as Moby-Dick and is drawn with mulberry32, seed 42.
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";

const LAGS = 20;
const ALPHABET = 26;
const RANDOM_SEED = 42;

const [, , mobyPath, pridePath, outputPath, retrieved] = process.argv;
if (!mobyPath || !pridePath || !outputPath || !retrieved) {
  console.error(
    "usage: node scripts/gen-english-reference.mjs <moby.txt> <pride.txt> <out.json> <retrieved-date>",
  );
  process.exit(2);
}
if (!/^\d{4}-\d{2}-\d{2}$/.test(retrieved)) {
  console.error("the retrieved date must be given as YYYY-MM-DD");
  process.exit(2);
}

// Returns the letters as values 0 to 25 and the source record of the raw file.
function readBook(path) {
  const raw = readFileSync(path);
  const text = raw.toString("utf8");
  const startIndex = text.indexOf("*** START");
  const endIndex = text.indexOf("*** END");
  if (startIndex < 0 || endIndex < 0) {
    throw new Error(`missing *** START or *** END marker in ${path}`);
  }
  const startLineEnd = text.indexOf("\n", startIndex);
  if (startLineEnd < 0 || startLineEnd >= endIndex) {
    throw new Error(
      `the *** START marker is not before the *** END marker in ${path}`,
    );
  }
  const body = text.slice(startLineEnd + 1, endIndex);
  // Filter before uppercasing, as in gen-bigram-table.mjs.
  const stream = body.replace(/[^A-Za-z]/g, "").toUpperCase();
  const values = new Uint8Array(stream.length);
  for (let i = 0; i < stream.length; i++) {
    values[i] = stream.charCodeAt(i) - 65;
  }
  return {
    values,
    sha256: createHash("sha256").update(raw).digest("hex"),
  };
}

// Mulberry32, a small seeded generator. The same seed gives the same sequence on every run.
function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function measure(values) {
  const n = values.length;
  const counts = new Array(ALPHABET).fill(0);
  for (const v of values) {
    counts[v] += 1;
  }
  let entropyBits = 0;
  let pairs = 0;
  for (const c of counts) {
    if (c > 0) {
      const p = c / n;
      entropyBits -= p * Math.log2(p);
    }
    pairs += c * (c - 1);
  }
  const autocorrelation = [];
  for (let k = 1; k <= LAGS; k++) {
    let equal = 0;
    for (let i = 0; i + k < n; i++) {
      if (values[i] === values[i + k]) {
        equal += 1;
      }
    }
    autocorrelation.push(equal / (n - k));
  }
  return {
    letters: n,
    entropyBits,
    ioc: pairs / (n * (n - 1)),
    autocorrelation,
  };
}

const moby = readBook(mobyPath);
const pride = readBook(pridePath);
if (moby.values.length < 2 || pride.values.length < 2) {
  console.error("each English text needs at least two letters");
  process.exit(1);
}

const next = mulberry32(RANDOM_SEED);
const randomValues = new Uint8Array(moby.values.length);
for (let i = 0; i < randomValues.length; i++) {
  randomValues[i] = Math.floor(next() * ALPHABET);
}

const data = {
  lags: LAGS,
  references: [
    {
      id: "moby-dick",
      kind: "english",
      source: {
        title: "Moby-Dick; or, The Whale",
        author: "Herman Melville",
        publisher: "Project Gutenberg, eBook 2701",
        url: "https://www.gutenberg.org/ebooks/2701",
        licence: "Public domain in the United States",
        retrieved,
        sha256: moby.sha256,
      },
      ...measure(moby.values),
    },
    {
      id: "pride-and-prejudice",
      kind: "english",
      source: {
        title: "Pride and Prejudice",
        author: "Jane Austen",
        publisher: "Project Gutenberg, eBook 1342",
        url: "https://www.gutenberg.org/ebooks/1342",
        licence: "Public domain in the United States",
        retrieved,
        sha256: pride.sha256,
      },
      ...measure(pride.values),
    },
    {
      id: "uniform-random",
      kind: "random",
      source: {
        generator: "mulberry32",
        seed: RANDOM_SEED,
        letters: randomValues.length,
        method: "floor(next() * 26) for each letter",
      },
      ...measure(randomValues),
    },
  ],
};

writeFileSync(outputPath, `${JSON.stringify(data, null, 2)}\n`);
for (const reference of data.references) {
  console.log(
    `${reference.id} letters ${reference.letters} entropy ${reference.entropyBits} ioc ${reference.ioc}`,
  );
}
