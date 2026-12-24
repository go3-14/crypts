#!/usr/bin/env node
// Measures how often the Caesar ranking puts the true shift first, at each text length, and writes the
// result as JSON. The ranking is the page's own rankShifts, loaded from app/analysis/shiftRanking.ts,
// and the encryption is the page's own caesarEncrypt. Nothing is copied.
//
// Usage:
//   node scripts/measure-caesar.mjs --corpus PATH --out PATH --date YYYY-MM-DD --seed N --texts N
//   node scripts/measure-caesar.mjs --corpus PATH --out PATH --date YYYY-MM-DD --seed N --texts N --check
//
// --corpus may be replaced by CORPUS_FILE in the environment. The corpus is the local text of
// Pride and Prejudice (Project Gutenberg eBook 1342). Its path is an input only and is never written.
//
// Method. For each length L, the generator is reset to the seed, so every run with that seed draws the
// same windows and shifts. A text is a window of L letters taken at a random start in the corpus letters
// between the markers, encrypted with a random shift. A success is a text whose top-ranked shift equals
// the shift used. Each length is measured on the same number of texts.
//
// --check recomputes the 10 letter row and compares it with the stored row. It exits 1 on a mismatch and
// writes nothing. A run without --check writes the output file only after every length is measured.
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
const MIN_TEXTS = 1000;
const ALPHABET = 26;
const SOURCE = {
  title: "Pride and Prejudice",
  author: "Jane Austen",
  url: "https://www.gutenberg.org/cache/epub/1342/pg1342.txt",
  licence: "Public domain in the USA, Project Gutenberg eBook 1342",
};

function usage(message) {
  return new Error(
    `${message}\nusage: node scripts/measure-caesar.mjs --corpus PATH --out PATH --date YYYY-MM-DD --seed N --texts N [--check]`,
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
  if (texts < MIN_TEXTS) {
    throw usage(`--texts must be at least ${MIN_TEXTS}`);
  }
  return {
    out: options.out,
    date: options.date,
    seed: Number(options.seed),
    texts,
    check: options.check,
  };
}

// The number of texts whose top-ranked shift is the shift they were encrypted with. The generator is
// reset to the seed, so the same seed always gives the same count.
function countSuccesses({ letters, length, texts, seed, encrypt, rank }) {
  const next = mulberry32(seed);
  const span = letters.length - length + 1;
  let successes = 0;
  for (let i = 0; i < texts; i++) {
    const start = Math.floor(next() * span);
    const shift = Math.floor(next() * ALPHABET);
    const plain = letters.slice(start, start + length);
    const top = rank(encrypt(plain, shift))[0];
    if (top !== undefined && top.shift === shift) successes++;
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

  const shifting = await loadEngine("app/analysis/shiftRanking.ts");
  const cipher = await loadEngine("app/engine/monoalphabetic.ts");
  const rank = shifting.rankShifts;
  const encrypt = cipher.caesarEncrypt;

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
      encrypt,
      rank,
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
      encrypt,
      rank,
    });
    return {
      letters: length,
      texts: args.texts,
      successes,
      rate: rateOf(successes, args.texts),
    };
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
      ranking: "rankShifts (chi-squared against English letter frequencies)",
      success:
        "the top-ranked shift equals the shift the text was encrypted with",
      script: "scripts/measure-caesar.mjs",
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
