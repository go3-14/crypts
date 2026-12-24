// Builds the 8-bit quadgram table and its meta record from a local copy of Project Gutenberg
// eBook 2701 (Moby-Dick; or, The Whale). Node built-ins only.
//
// The committed JSON is formatted with prettier after this script runs (npm run format:check).
// Usage: node scripts/gen-quadgram-table.mjs <source.txt> <out.q8> <out.meta.json> <retrieved-date>
//
// The source text is read from the path given on the command line. It is never copied into
// the repository. The letters between the *** START and *** END markers are reduced to one stream
// of ASCII letters, uppercased (the same rule as scripts/gen-bigram-table.mjs). Every window of four
// consecutive letters is counted into a table of 26 to the power 4 entries.
//
// Each entry holds log10(max(count, FLOOR) / windows). The values are quantised to one byte with
// 255 steps between lo and hi, which are rounded outward to six decimal places. The byte for
// entry index q dequantises to lo + q * (hi - lo) / 255. The index of a quadgram a b c d is
// ((a * 26 + b) * 26 + c) * 26 + d, with A = 0 and Z = 25.
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";

const FLOOR = 0.01;
const ALPHABET = 26;
const TABLE_SIZE = ALPHABET ** 4;

const [, , inputPath, binaryPath, metaPath, retrieved] = process.argv;
if (!inputPath || !binaryPath || !metaPath || !retrieved) {
  console.error(
    "usage: node scripts/gen-quadgram-table.mjs <source.txt> <out.q8> <out.meta.json> <retrieved-date>",
  );
  process.exit(2);
}
if (!/^\d{4}-\d{2}-\d{2}$/.test(retrieved)) {
  console.error("the retrieved date must be given as YYYY-MM-DD");
  process.exit(2);
}

const raw = readFileSync(inputPath);
const text = raw.toString("utf8");
const startMarker = "*** START";
const endMarker = "*** END";
const startIndex = text.indexOf(startMarker);
const endIndex = text.indexOf(endMarker);
if (startIndex < 0 || endIndex < 0) {
  console.error("missing *** START or *** END marker in the source text");
  process.exit(1);
}
const startLineEnd = text.indexOf("\n", startIndex);
if (startLineEnd < 0 || startLineEnd >= endIndex) {
  console.error("the *** START marker is not before the *** END marker");
  process.exit(1);
}

const body = text.slice(startLineEnd + 1, endIndex);
// The filter runs before the uppercasing, as in gen-bigram-table.mjs. Some non-ASCII letters
// uppercase to ASCII, for example U+0131 (dotless i) to I and U+017F (long s) to S.
const stream = body.replace(/[^A-Za-z]/g, "").toUpperCase();
const letters = stream.length;
const windows = letters - 3;
if (windows < 1) {
  console.error(
    "the source text has fewer than four letters between the markers",
  );
  process.exit(1);
}

const counts = new Uint32Array(TABLE_SIZE);
for (let i = 0; i < windows; i++) {
  const index =
    (((stream.charCodeAt(i) - 65) * ALPHABET +
      (stream.charCodeAt(i + 1) - 65)) *
      ALPHABET +
      (stream.charCodeAt(i + 2) - 65)) *
      ALPHABET +
    (stream.charCodeAt(i + 3) - 65);
  counts[index] += 1;
}

const values = new Float64Array(TABLE_SIZE);
let min = Infinity;
let max = -Infinity;
for (let q = 0; q < TABLE_SIZE; q++) {
  const value = Math.log10(Math.max(counts[q], FLOOR) / windows);
  values[q] = value;
  if (value < min) min = value;
  if (value > max) max = value;
}

// Round the range outward to six decimal places, so the stored lo and hi contain every value.
const lo = Math.floor(min * 1e6) / 1e6;
const hi = Math.ceil(max * 1e6) / 1e6;
const bytes = new Uint8Array(TABLE_SIZE);
for (let q = 0; q < TABLE_SIZE; q++) {
  const level = Math.round(((values[q] - lo) / (hi - lo)) * 255);
  bytes[q] = Math.min(255, Math.max(0, level));
}

const meta = {
  source: {
    title: "Moby-Dick; or, The Whale",
    author: "Herman Melville",
    publisher: "Project Gutenberg, eBook 2701",
    url: "https://www.gutenberg.org/ebooks/2701",
    licence: "Public domain in the United States",
    retrieved,
    sha256: createHash("sha256").update(raw).digest("hex"),
  },
  letters,
  windows,
  byteLength: TABLE_SIZE,
  alphabet: ALPHABET,
  floor: FLOOR,
  score: "log10(max(count, floor) / windows)",
  quantisation: {
    levels: 256,
    lo,
    hi,
    dequantise: "value = lo + q * (hi - lo) / 255",
  },
  index: "((a * 26 + b) * 26 + c) * 26 + d, with A = 0 and Z = 25",
};

writeFileSync(binaryPath, Buffer.from(bytes));
writeFileSync(metaPath, `${JSON.stringify(meta, null, 2)}\n`);
console.log(`letters ${letters}`);
console.log(`windows ${windows}`);
console.log(`bytes ${TABLE_SIZE}`);
console.log(`lo ${lo} hi ${hi}`);
