#!/usr/bin/env node
// Measures how often the affine break puts the true key first, at each text length, and writes the
// result as JSON. The ranking is the page's own brute-force run, affineBruteForce, loaded from
// app/algorithms/affine/attacks/bruteForce.ts and driven to the end. Its bigram score is the page's own
// logProbability table (app/analysis/bigram.ts). The encryption is the page's own encryptAffine. Nothing
// is copied.
//
// Usage:
//   node scripts/measure-affine.mjs --corpus PATH --out PATH --date YYYY-MM-DD --seed N --texts N
//   node scripts/measure-affine.mjs --corpus PATH --out PATH --date YYYY-MM-DD --seed N --texts N --check
//
// --corpus may be replaced by CORPUS_FILE in the environment. The corpus is the local text of
// Pride and Prejudice (Project Gutenberg eBook 1342). Its path is an input only and is never written.
//
// Method. For each length L, the generator is reset to the seed, so every run with that seed draws the
// same windows and keys. A text is a window of L letters taken at a random start in the corpus letters
// between the markers, encrypted with a key drawn from listAffineKeys (312 valid keys). The page ranks
// all 312 keys. The ranking's first candidate is the page's answer. A success is a text whose first
// candidate is the key it was encrypted with. A tie at the top is resolved the way the page resolves
// it: the candidates are in listAffineKeys order (a ascending, then b ascending), so a tied key that
// comes earlier in that order is first, and counts as the answer. Each length is measured on the same
// number of texts.
//
// --texts must be at least 1. A result file (any --out other than /dev/null) needs at least 1000 texts
// per length. --check recomputes the 10 letter row and compares it with the stored row. It exits 1 on a
// mismatch and writes nothing. A run without --check writes the output file only after every length is
// measured.
import { readFileSync } from "node:fs";
import {
  checkCorpus,
  corpusLetters,
  loadEngine,
  mulberry32,
  parseOptions,
  runMain,
  writeResult,
} from "./measure-common.mjs";

const LENGTHS = [10, 20, 30, 40, 60, 80, 120, 200, 400];
const CHECK_LENGTH = 10;
const MIN_TEXTS_FOR_RESULT = 1000;
const KEY_COUNT = 312;
const SOURCE = {
  title: "Pride and Prejudice",
  author: "Jane Austen",
  url: "https://www.gutenberg.org/cache/epub/1342/pg1342.txt",
  licence: "Public domain in the USA, Project Gutenberg eBook 1342",
};

function usage(message) {
  return new Error(
    `${message}\nusage: node scripts/measure-affine.mjs --corpus PATH --out PATH --date YYYY-MM-DD --seed N --texts N [--check]`,
  );
}

function parseArguments(argv) {
  const options = parseOptions(argv, {
    valueNames: ["corpus", "out", "date", "seed", "texts"],
    flagNames: ["check"],
  });
  if (options.out === undefined) throw usage("--out is required");
  if (options.date === undefined || !/^\d{4}-\d{2}-\d{2}$/.test(options.date)) {
    throw usage("--date must be given as YYYY-MM-DD");
  }
  if (options.seed === undefined || !/^\d+$/.test(options.seed)) {
    throw usage("--seed must be a whole number");
  }
  if (options.texts === undefined || !/^\d+$/.test(options.texts)) {
    throw usage("--texts must be a whole number");
  }
  const texts = Number(options.texts);
  if (texts < 1) {
    throw usage("--texts must be at least 1");
  }
  if (options.out !== "/dev/null" && texts < MIN_TEXTS_FOR_RESULT) {
    throw usage(
      `a result file needs at least ${MIN_TEXTS_FOR_RESULT} texts per length, so --texts must be at least ${MIN_TEXTS_FOR_RESULT}`,
    );
  }
  return {
    out: options.out,
    date: options.date,
    seed: Number(options.seed),
    texts,
    check: options.check,
  };
}

// Runs the page's brute-force attack to its end and returns the ranked candidates. The generator yields
// progress after each multiplier, and the final value is the result, so nothing is cut short.
function rankKeys(attack, ciphertext) {
  const run = attack({ ciphertext });
  let step = run.next();
  while (!step.done) step = run.next();
  if (step.value.complete !== true) {
    throw new Error("the page's brute-force run did not try all 312 keys");
  }
  return step.value.candidates;
}

// The number of texts whose first-ranked key is the key they were encrypted with. The generator is reset
// to the seed, so the same seed always gives the same count.
function countSuccesses({
  letters,
  length,
  texts,
  seed,
  keys,
  encrypt,
  attack,
}) {
  const next = mulberry32(seed);
  const span = letters.length - length + 1;
  let successes = 0;
  for (let i = 0; i < texts; i++) {
    const start = Math.floor(next() * span);
    const key = keys[Math.floor(next() * keys.length)];
    const plain = letters.slice(start, start + length);
    const first = rankKeys(attack, encrypt(plain, key.a, key.b))[0];
    if (first !== undefined && first.a === key.a && first.b === key.b) {
      successes++;
    }
  }
  return successes;
}

function rateOf(successes, texts) {
  return Math.round((successes / texts) * 1000) / 1000;
}

async function main() {
  const argv = process.argv.slice(2);
  // The corpus check comes first, so a missing corpus refuses before any argument, engine or file is used.
  const { text, sha256 } = checkCorpus(corpusPathOf(argv));
  const args = parseArguments(argv);
  const letters = corpusLetters(text);
  if (letters.length < Math.max(...LENGTHS) + 1) {
    throw new Error("corpus has too few letters between the markers");
  }

  const engine = await loadEngine("app/engine/affine.ts");
  const brute = await loadEngine("app/algorithms/affine/attacks/bruteForce.ts");
  const keys = engine.listAffineKeys();
  if (keys.length !== KEY_COUNT) {
    throw new Error(`expected ${KEY_COUNT} keys, found ${keys.length}`);
  }
  const attack = brute.affineBruteForce;
  const encrypt = engine.encryptAffine;

  if (args.check) {
    const stored = readStored(args.out);
    if (stored.seed !== args.seed) {
      throw new Error(
        `check failed: the output file was measured with seed ${stored.seed}, not ${args.seed}`,
      );
    }
    const row = stored.rows.find((item) => item.letters === CHECK_LENGTH);
    if (row === undefined) {
      throw new Error(
        `check failed: the output file has no ${CHECK_LENGTH} letter row`,
      );
    }
    if (row.texts !== args.texts) {
      throw new Error(
        `check failed: the stored row has ${row.texts} texts, not ${args.texts}`,
      );
    }
    const successes = countSuccesses({
      letters,
      length: CHECK_LENGTH,
      texts: args.texts,
      seed: args.seed,
      keys,
      encrypt,
      attack,
    });
    const rate = rateOf(successes, args.texts);
    if (successes !== row.successes || rate !== row.rate) {
      throw new Error(
        `check failed: ${CHECK_LENGTH} letters measured ${successes} of ${args.texts} (${rate}), stored ${row.successes} of ${row.texts} (${row.rate})`,
      );
    }
    process.stdout.write(
      `check ok: ${CHECK_LENGTH} letters, ${successes} of ${args.texts} (${rate}), matches the stored row\n`,
    );
    return 0;
  }

  const rows = LENGTHS.map((length) => {
    const successes = countSuccesses({
      letters,
      length,
      texts: args.texts,
      seed: args.seed,
      keys,
      encrypt,
      attack,
    });
    const row = {
      letters: length,
      texts: args.texts,
      successes,
      rate: rateOf(successes, args.texts),
    };
    process.stdout.write(
      `${length} letters: ${successes} of ${args.texts} (${row.rate})\n`,
    );
    return row;
  });

  writeResult(args.out, {
    source: {
      ...SOURCE,
      retrieved: args.date,
      corpusSha256: sha256,
      corpusLetters: letters.length,
    },
    seed: args.seed,
    measure: {
      ranking:
        "affineBruteForce (mean bigram log probability over all 312 valid keys, app/analysis/bigram.ts)",
      success:
        "the first-ranked candidate equals the key the text was encrypted with. A tie at the top goes to the earlier key in listAffineKeys order, as the page ranks it",
      script: "scripts/measure-affine.mjs",
    },
    rows,
  });
  process.stdout.write(`wrote ${rows.length} rows to ${args.out}\n`);
  return 0;
}

// The corpus path: the value after --corpus, else CORPUS_FILE, else undefined. The check that refuses a
// missing corpus reads this before the other arguments are parsed.
function corpusPathOf(argv) {
  const index = argv.indexOf("--corpus");
  if (index >= 0) return argv[index + 1];
  return process.env.CORPUS_FILE;
}

function readStored(path) {
  const parsed = JSON.parse(readFileSync(path, "utf8"));
  if (!Array.isArray(parsed.rows)) {
    throw new Error("check failed: the output file has no rows");
  }
  return parsed;
}

void runMain(main);
