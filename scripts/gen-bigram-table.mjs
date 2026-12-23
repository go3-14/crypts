// Reproduces app/analysis/data/english-bigrams.json from a local copy of Project Gutenberg
// eBook 2701 (Moby-Dick; or, The Whale). Node built-ins only.
//
// Usage: node scripts/gen-bigram-table.mjs <path-to-local-pg2701.txt> <output.json>
//
// The source text is read from the path given on the command line. It is never copied into
// the repository. The letters between the *** START and *** END markers are reduced to one stream
// of ASCII letters, uppercased, and every consecutive pair is counted into a 26 by 26 matrix.
import { readFileSync, writeFileSync } from "node:fs";

const [, , inputPath, outputPath] = process.argv;
if (!inputPath || !outputPath) {
  console.error(
    "usage: node scripts/gen-bigram-table.mjs <source.txt> <output.json>",
  );
  process.exit(2);
}

const text = readFileSync(inputPath, "utf8");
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
// The filter runs before the uppercasing. Some non-ASCII letters uppercase to ASCII, for example
// U+0131 (dotless i) to I and U+017F (long s) to S, so uppercasing first would count them.
const stream = body.replace(/[^A-Za-z]/g, "").toUpperCase();

const counts = Array.from({ length: 26 }, () => new Array(26).fill(0));
let letters = 0;
let previous = -1;
for (let i = 0; i < stream.length; i++) {
  const code = stream.charCodeAt(i) - 65;
  letters += 1;
  if (previous >= 0) {
    counts[previous][code] += 1;
  }
  previous = code;
}

const data = {
  source: {
    title: "Moby-Dick; or, The Whale",
    author: "Herman Melville",
    publisher: "Project Gutenberg, eBook 2701",
    url: "https://www.gutenberg.org/ebooks/2701",
    licence: "Public domain in the United States",
    retrieved: "2026-12-23",
  },
  letters,
  pairs: letters - 1,
  counts,
};

writeFileSync(outputPath, `${JSON.stringify(data, null, 2)}\n`);
console.log(`letters ${letters}`);
console.log(`pairs ${letters - 1}`);
