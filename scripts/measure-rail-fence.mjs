#!/usr/bin/env node
// Measures how often the rail fence ranking puts the true rail count first, for every count from 2 to 10
// at text lengths 50, 100, 200 and 400, and writes the result as JSON. The ranking is the page's own
// rankRails (app/algorithms/rail-fence/attacks/bruteForceRails.ts), scored with the page's own quadgram
// table (app/analysis/data/english-quadgrams.q8, with its meta record, loaded by loadQuadgrams in
// app/algorithms/substitution/quadgrams.ts). The encryption is the page's own railEncrypt
// (app/engine/railfence.ts). Nothing is copied.
//
// Usage, every cell and the committed file:
//   node scripts/measure-rail-fence.mjs --corpus PATH --date YYYY-MM-DD --seed N --assemble
// Usage, the cells only (no committed file is written):
//   node scripts/measure-rail-fence.mjs --corpus PATH --date YYYY-MM-DD --seed N
// Options: --fresh measures every cell again instead of reusing a complete cell file.
//
// --corpus may be replaced by CORPUS_FILE in the environment. The corpus is the local text of
// Pride and Prejudice (Project Gutenberg eBook 1342). Its path is an input only and is never written;
// only its sha256 is recorded, and the run refuses a corpus whose sha256 is not the committed constant.
//
// Method. Each cell is one rail count and one text length, with TEXTS_PER_CELL texts. The generator for a
// cell is seeded from the run seed, the count and the length, so the same seed always draws the same texts.
// For each text: a start is drawn from the corpus letters (the draw order of the research railFamily), the
// window is encrypted with the count, and every count from RAIL_MIN to RAIL_MAX is ranked by rankRails.
// Success: the first-ranked count equals the count the text was encrypted with. A tie goes to the smaller
// count, as the page ranks it.
//
// A cell is complete only when all its texts are measured. Its result is written to a cell file in the
// git directory (not committed) only after it is complete, so an interrupted run leaves no partial cell.
// The committed file app/algorithms/rail-fence/attacks/reliability.json is written by --assemble, and only
// when all 36 cells are present.
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import {
  checkCorpus,
  corpusLetters,
  loadEngine,
  mulberry32,
  parseOptions,
  REPO_ROOT,
  runMain,
  writeResult,
} from "./measure-common.mjs";

const COUNTS = [2, 3, 4, 5, 6, 7, 8, 9, 10];
const LENGTHS = [50, 100, 200, 400];
const TEXTS_PER_CELL = 20;
const EXPECTED_CORPUS_SHA256 =
  "db9ada266958b1876bb95abedc2e9531813daafcb2ff9c6cf1218d1bfe856883";
const Q8_PATH = resolve(REPO_ROOT, "app/analysis/data/english-quadgrams.q8");
const META_PATH = resolve(
  REPO_ROOT,
  "app/analysis/data/english-quadgrams.meta.json",
);
const RELIABILITY_PATH = resolve(
  REPO_ROOT,
  "app/algorithms/rail-fence/attacks/reliability.json",
);
const SOURCE = {
  title: "Pride and Prejudice",
  author: "Jane Austen",
  url: "https://www.gutenberg.org/cache/epub/1342/pg1342.txt",
  licence: "Public domain in the USA, Project Gutenberg eBook 1342",
};

function usage(message) {
  return new Error(
    `${message}\nusage: node scripts/measure-rail-fence.mjs --corpus PATH --date YYYY-MM-DD --seed N [--assemble] [--fresh]`,
  );
}

function parseArguments(argv) {
  const options = parseOptions(argv, {
    valueNames: ["corpus", "date", "seed"],
    flagNames: ["assemble", "fresh"],
  });
  if (options.date === undefined || !/^\d{4}-\d{2}-\d{2}$/.test(options.date)) {
    throw usage("--date must be given as YYYY-MM-DD");
  }
  if (options.seed === undefined || !/^\d+$/.test(options.seed)) {
    throw usage("--seed must be a whole number");
  }
  return {
    date: options.date,
    seed: Number(options.seed),
    assemble: options.assemble,
    fresh: options.fresh,
  };
}

// The corpus path: the value after --corpus, else CORPUS_FILE, else undefined. The corpus is checked
// before any other argument is used.
function corpusPathOf(argv) {
  const index = argv.indexOf("--corpus");
  if (index >= 0) return argv[index + 1];
  return process.env.CORPUS_FILE;
}

// The cell files live in the git directory, so they are never committed. A worktree's .git is a file,
// so the directory comes from git itself.
function cellDirectory() {
  const gitDir = execFileSync("git", ["rev-parse", "--git-dir"], {
    cwd: REPO_ROOT,
    encoding: "utf8",
  }).trim();
  return resolve(REPO_ROOT, gitDir, "phase4-measure", "measure-rail-fence");
}

function cellPath(directory, count, length, seed, date) {
  return join(directory, `cell-${count}-${length}-seed${seed}-${date}.json`);
}

// Measures one cell. The generator draws the start first and the window second, as the research did.
function measureCell({
  letters,
  count,
  length,
  seed,
  scoreFn,
  engine,
  ranker,
}) {
  const next = mulberry32((seed + count * 7919 + length * 104729) >>> 0);
  const span = letters.length - length - 1;
  let successes = 0;
  for (let i = 0; i < TEXTS_PER_CELL; i++) {
    const start = Math.floor(next() * span);
    const plain = letters.slice(start, start + length);
    const cipher = engine.railEncrypt(plain, count);
    const ranked = ranker(cipher, scoreFn);
    if (ranked[0] !== undefined && ranked[0].rails === count) {
      successes++;
    }
  }
  return {
    rails: count,
    letters: length,
    texts: TEXTS_PER_CELL,
    successes,
    rate: Math.round((successes / TEXTS_PER_CELL) * 1000) / 1000,
  };
}

async function main() {
  const argv = process.argv.slice(2);
  // The corpus check comes first, so a missing corpus refuses before any engine or file is used.
  const { text, sha256 } = checkCorpus(corpusPathOf(argv));
  if (sha256 !== EXPECTED_CORPUS_SHA256) {
    throw new Error(
      "corpus sha256 does not match the committed constant (Pride and Prejudice, eBook 1342)",
    );
  }
  const args = parseArguments(argv);
  const letters = corpusLetters(text);
  if (letters.length < Math.max(...LENGTHS) + 2) {
    throw new Error("corpus has too few letters between the markers");
  }

  const engine = await loadEngine("app/engine/railfence.ts");
  const attack = await loadEngine(
    "app/algorithms/rail-fence/attacks/bruteForceRails.ts",
  );
  const quadgrams = await loadEngine(
    "app/algorithms/substitution/quadgrams.ts",
  );
  const binary = new Uint8Array(readFileSync(Q8_PATH));
  const meta = JSON.parse(readFileSync(META_PATH, "utf8"));
  const scoreFn = quadgrams.loadQuadgrams(binary, meta);

  const directory = cellDirectory();
  mkdirSync(directory, { recursive: true });
  const rows = [];
  for (const count of COUNTS) {
    for (const length of LENGTHS) {
      const file = cellPath(directory, count, length, args.seed, args.date);
      let row;
      if (!args.fresh && existsSync(file)) {
        row = JSON.parse(readFileSync(file, "utf8"));
      } else {
        row = measureCell({
          letters,
          count,
          length,
          seed: args.seed,
          scoreFn,
          engine,
          ranker: attack.rankRails,
        });
        writeFileSync(file, `${JSON.stringify(row)}\n`, "utf8");
      }
      rows.push(row);
      process.stdout.write(
        `rails ${count}, ${length} letters: ${row.successes} of ${row.texts} (${row.rate})\n`,
      );
    }
  }

  if (rows.length !== COUNTS.length * LENGTHS.length) {
    throw new Error(`expected 36 cells, found ${rows.length}`);
  }
  if (!args.assemble) {
    process.stdout.write(
      `measured ${rows.length} cells; the committed file was not written (no --assemble)\n`,
    );
    return 0;
  }

  writeResult(RELIABILITY_PATH, {
    source: {
      ...SOURCE,
      retrieved: args.date,
      corpusSha256: sha256,
      corpusLetters: letters.length,
    },
    seed: args.seed,
    asOf: args.date,
    texts: TEXTS_PER_CELL,
    measure: {
      ranking:
        "rankRails (app/algorithms/rail-fence/attacks/bruteForceRails.ts): every rail count from 2 to 10, scored with the quadgram table app/analysis/data/english-quadgrams.q8 through loadQuadgrams",
      success:
        "the first-ranked count equals the count the text was encrypted with. A tie goes to the smaller count, as the page ranks it",
      counts: COUNTS,
      lengths: LENGTHS,
      script: "scripts/measure-rail-fence.mjs",
    },
    rows,
  });
  process.stdout.write(
    `wrote ${rows.length} rows to app/algorithms/rail-fence/attacks/reliability.json\n`,
  );
  return 0;
}

void runMain(main);
