#!/usr/bin/env node
// Writes app/lab/data/english-digram-reference.json: the English mean neighbouring-pair score and the
// English block statistics that the lab's digram readouts show beside a text's own values.
//
// The values are measured by the lab's own code (measureStatistics in app/lab/identify/statistics.ts),
// on the letters of Moby-Dick (Project Gutenberg eBook 2701), so the reference and the readouts use
// the same arithmetic.
//
// Usage:
//   CORPUS_REF_FILE=PATH node scripts/gen-english-digram-reference.mjs --date YYYY-MM-DD
//
// The corpus path is read from CORPUS_REF_FILE only. It is a local input and is never written. The output
// holds numbers and source metadata, never corpus text.
import {
  checkCorpus,
  corpusLetters,
  loadEngine,
  parseOptions,
  REPO_ROOT,
  runMain,
  writeResult,
} from "./measure-common.mjs";
import { resolve } from "node:path";

const OUT = resolve(REPO_ROOT, "app/lab/data/english-digram-reference.json");
const SOURCE = {
  title: "Moby-Dick; or, The Whale",
  author: "Herman Melville",
  url: "https://www.gutenberg.org/cache/epub/2701/pg2701.txt",
  licence: "Public domain in the USA, Project Gutenberg eBook 2701",
};

function usage(message) {
  return new Error(
    `${message}\nusage: CORPUS_REF_FILE=PATH node scripts/gen-english-digram-reference.mjs --date YYYY-MM-DD`,
  );
}

async function main() {
  const options = parseOptions(process.argv.slice(2), {
    valueNames: ["date"],
    flagNames: [],
  });
  if (options.date === undefined || !/^\d{4}-\d{2}-\d{2}$/.test(options.date)) {
    throw usage("--date must be given as YYYY-MM-DD");
  }
  const path = process.env.CORPUS_REF_FILE;
  if (path === undefined || path === "") {
    throw usage(
      "CORPUS_REF_FILE is not set: point it at a local copy of Moby-Dick",
    );
  }

  const { text, sha256 } = checkCorpus(path);
  const letters = corpusLetters(text);
  const values = Array.from(letters, (letter) => letter.charCodeAt(0) - 65);

  const statistics = await loadEngine("app/lab/identify/statistics.ts");
  const measured = statistics.measureStatistics(values);
  const { digPer, blk2e, blk2o, dbl2e, blk3 } = measured;
  if (
    [digPer, blk2e, blk2o, dbl2e, blk3].some(
      (value) => value === null || !Number.isFinite(value),
    )
  ) {
    throw new Error("the corpus gave a statistic that is not a finite number");
  }

  // Everything is computed before the file is written, so a failed run leaves no partial output.
  writeResult(OUT, {
    source: {
      ...SOURCE,
      corpusSha256: sha256,
      corpusLetters: values.length,
      generatedOn: options.date,
    },
    meanPairScore: digPer,
    blocks: { blk2e, blk2o, dbl2e, blk3 },
  });
  process.stdout.write(`wrote ${OUT}\n`);
  return 0;
}

void runMain(main);
