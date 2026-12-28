#!/usr/bin/env node
// Measures the columnar search at each text length and writes the rates, with the cause of each known-width
// miss, to app/algorithms/columnar-transposition/attacks/reliability.json. The searches are the product's own,
// loaded from app/algorithms/columnar-transposition/attacks/anagramSearch.ts: columnarWidthSearch (widths 2 to 12,
// every order up to width 8, then the climb with 30 restarts) and columnarOrderSearch (the known-width search at
// the true width). The scorer is the page's quadgram table through loadQuadgrams. The encryption is the engine's
// columnarEncrypt. Nothing is copied.
//
// Usage:
//   node scripts/measure-columnar.mjs --corpus PATH --date YYYY-MM-DD --seed N [--scorer quadgram|digram] [--part I --of K] [--max-trials N] [--only-width W]
//   node scripts/measure-columnar.mjs --corpus PATH --date YYYY-MM-DD --seed N [--scorer quadgram|digram] --assemble
//   node scripts/measure-columnar.mjs --corpus PATH --date YYYY-MM-DD --seed N [--scorer quadgram|digram] --dry-cells
//
// --scorer chooses the score the searches rank readings by. quadgram (the default) writes attacks/reliability.json
// from the quadgram table. digram ranks by letter pairs (app/analysis/digramScore.ts), needs no table, and writes
// attacks/reliability-digram.json. Both use the same cells, texts, seeds and method, and their results folders
// are separate.
//
// --corpus may be replaced by CORPUS_FILE in the environment. The corpus is the local text of Pride and
// Prejudice (Project Gutenberg eBook 1342). Its path is an input only and is never written; its SHA-256 is
// checked against COLUMNAR_CORPUS_SHA256 before any trial runs.
//
// Units. A unit is one trial: width W (2 to 12), text length L (50, 100, 200 or 400 letters) and trial index
// T (0 to 19). That is 44 cells of 20 texts, 880 trials. Each trial writes one result file when it finishes,
// so a finished trial is never run again. A worker claims a unit with an exclusive claim file, so any number of
// worker processes can run side by side without repeating a trial. A claim whose process has exited is taken
// over. Results live in the git directory of this worktree, under phase4-measure/measure-columnar (not committed).
// --part I --of K names a worker for the log. Start as many workers as the machine has room for. --only-width W
// limits a worker to one width (for timing); it does not change any trial.
//
// Method, per trial. The trial seed comes from the run seed, W, L and T only, so it never depends on the order
// the units run in. From that seed: a start position in the corpus letters, a random permutation of the W
// columns (the true order), the keyword that gives that order, and the encryption of the letters from the start.
// The width search runs on the ciphertext, and its top entry is the width the search answers. Then the known-width
// search runs at W. The order is exact when its reading equals the plaintext letter for letter. A miss is classed
// by score: if the searched reading scores above the true plaintext, the score prefers a wrong order (scoringMiss);
// if it scores at most the truth, the search stopped short of the true order (searchMiss).
//
// Assemble reads all 880 result files. It refuses to write when any cell has fewer than 20 trials, and it names
// the first missing unit. It writes the committed reliability file for its scorer, which has no timings in it.
import { execFileSync } from "node:child_process";
import {
  closeSync,
  existsSync,
  mkdirSync,
  openSync,
  readFileSync,
  renameSync,
  rmSync,
  unlinkSync,
  writeFileSync,
  writeSync,
} from "node:fs";
import { join, resolve } from "node:path";
import {
  REPO_ROOT,
  checkCorpus,
  corpusLetters,
  loadEngine,
  mulberry32,
  parseOptions,
  runMain,
  writeResult,
} from "./measure-common.mjs";

const COLUMNAR_CORPUS_SHA256 =
  "db9ada266958b1876bb95abedc2e9531813daafcb2ff9c6cf1218d1bfe856883";
const WIDTHS = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
const LENGTHS = [50, 100, 200, 400];
const TEXTS = 20;
const OUT_PATHS = {
  quadgram: resolve(
    REPO_ROOT,
    "app/algorithms/columnar-transposition/attacks/reliability.json",
  ),
  digram: resolve(
    REPO_ROOT,
    "app/algorithms/columnar-transposition/attacks/reliability-digram.json",
  ),
};
const SCORERS = ["quadgram", "digram"];
const SOURCE = {
  title: "Pride and Prejudice",
  author: "Jane Austen",
  url: "https://www.gutenberg.org/cache/epub/1342/pg1342.txt",
  licence: "Public domain in the USA, Project Gutenberg eBook 1342",
  retrieved: "2026-12-24",
};
const MEASURE = {
  script: "scripts/measure-columnar.mjs",
  widthRule:
    "the width is exact when the top entry of columnarWidthSearch (widths 2 to 12, sorted by quadgram score, a tie to the smaller width) has the true width",
  orderRule:
    "with the width known, the order is exact when columnarOrderSearch at the true width gives a reading equal to the plaintext letter for letter",
  missCauses: {
    scoringMiss:
      "the searched reading scored above the true plaintext, so the score prefers a wrong order",
    searchMiss:
      "the searched reading scored at most the true plaintext, so the search stopped short of the true order",
  },
  climb:
    "the product climb with insert and swap moves: widths above 8 are climbed with column moves and swaps, 30 restarts; widths up to 8 are enumerated in full. This is not the research swap-only climb",
  textsPerCell: TEXTS,
};
// The digram file. Its searches rank by letter pairs, so the rules and the climb line name that score. Everything
// else in the record is the same as the quadgram file.
const MEASURE_DIGRAM = {
  ...MEASURE,
  scorer: "digram",
  widthRule:
    "the width is exact when the top entry of columnarWidthSearch (widths 2 to 12, sorted by letter pair score, a tie to the smaller width) has the true width",
  orderRule:
    "with the width known, the order is exact when columnarOrderSearch at the true width, ranked by letter pair score, gives a reading equal to the plaintext letter for letter",
  missCauses: {
    scoringMiss:
      "the searched reading scored above the true plaintext by letter pairs, so the score prefers a wrong order",
    searchMiss:
      "the searched reading scored at most the true plaintext by letter pairs, so the search stopped short of the true order",
  },
};

function usage(message) {
  return new Error(
    `${message}\nusage: node scripts/measure-columnar.mjs --corpus PATH --date YYYY-MM-DD --seed N [--scorer quadgram|digram] [--part I --of K] [--max-trials N] [--only-width W] | --assemble | --dry-cells`,
  );
}

function parseArguments(argv) {
  const options = parseOptions(argv, {
    valueNames: [
      "corpus",
      "date",
      "seed",
      "scorer",
      "part",
      "of",
      "max-trials",
      "only-width",
    ],
    flagNames: ["assemble", "dry-cells"],
  });
  if (options.date === undefined || !/^\d{4}-\d{2}-\d{2}$/.test(options.date)) {
    throw usage("--date must be given as YYYY-MM-DD");
  }
  if (options.seed === undefined || !/^\d+$/.test(options.seed)) {
    throw usage("--seed must be a whole number");
  }
  const part = options.part === undefined ? 1 : Number(options.part);
  const of = options.of === undefined ? 1 : Number(options.of);
  if (
    !Number.isInteger(part) ||
    !Number.isInteger(of) ||
    part < 1 ||
    part > of
  ) {
    throw usage("--part I --of K needs whole numbers with 1 <= I <= K");
  }
  let maxTrials = null;
  if (options["max-trials"] !== undefined) {
    if (!/^\d+$/.test(options["max-trials"])) {
      throw usage("--max-trials must be a whole number");
    }
    maxTrials = Number(options["max-trials"]);
  }
  let onlyWidth = null;
  if (options["only-width"] !== undefined) {
    if (!WIDTHS.includes(Number(options["only-width"]))) {
      throw usage("--only-width must be a width from 2 to 12");
    }
    onlyWidth = Number(options["only-width"]);
  }
  const scorer = options.scorer === undefined ? "quadgram" : options.scorer;
  if (!SCORERS.includes(scorer)) {
    throw usage("--scorer must be quadgram or digram");
  }
  return {
    date: options.date,
    seed: Number(options.seed),
    scorer,
    part,
    of,
    maxTrials,
    onlyWidth,
    assemble: options.assemble,
    dryCells: options["dry-cells"],
  };
}

function corpusPathOf(argv) {
  const index = argv.indexOf("--corpus");
  if (index >= 0) return argv[index + 1];
  return process.env.CORPUS_FILE;
}

// The unit list in cell order (width, then length), then trial index. Each unit names its result file.
function unitsOf(resultDir, onlyWidth = null) {
  const units = [];
  for (const width of WIDTHS) {
    if (onlyWidth !== null && width !== onlyWidth) continue;
    for (const letters of LENGTHS) {
      for (let index = 0; index < TEXTS; index++) {
        const key = `w${width}-l${letters}-t${String(index).padStart(2, "0")}`;
        units.push({
          key,
          width,
          letters,
          index,
          path: join(resultDir, "trials", `${key}.json`),
          claim: join(resultDir, "claims", `${key}.claim`),
        });
      }
    }
  }
  return units;
}

// The git directory of this worktree, where the scratch results live. A linked worktree has a .git file, so the
// path comes from git. Each scorer has its own folder, so the two runs never share a trial.
function resultDirOf(scorer) {
  const gitDir = execFileSync("git", ["rev-parse", "--git-dir"], {
    cwd: REPO_ROOT,
    encoding: "utf8",
  }).trim();
  const folder =
    scorer === "digram" ? "measure-columnar-digram" : "measure-columnar";
  return join(resolve(REPO_ROOT, gitDir), "phase4-measure", folder);
}

// A seed for one trial, from the run seed and the unit only. Four mixing steps, so neighbouring units differ.
function trialSeedOf(seed, width, letters, index) {
  let h = seed >>> 0;
  for (const value of [width, letters, index]) {
    h = Math.imul(h ^ value, 0x9e3779b1) >>> 0;
    h ^= h >>> 15;
  }
  return h >>> 0;
}

function indicesOf(text) {
  const out = new Uint8Array(text.length);
  for (let i = 0; i < text.length; i++) out[i] = text.charCodeAt(i) - 65;
  return out;
}

// A permutation of 0 to width-1, shuffled with the trial's generator (Fisher-Yates).
function shuffledOrder(width, next) {
  const order = Array.from({ length: width }, (_, i) => i);
  for (let i = width - 1; i > 0; i--) {
    const j = Math.floor(next() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  return order;
}

function sameOrder(a, b) {
  return a.length === b.length && a.every((value, i) => value === b[i]);
}

function rateOf(successes, texts) {
  return Math.round((successes / texts) * 1000) / 1000;
}

// One trial. It throws if the engine does not round-trip, because a wrong round trip would make every rate wrong.
function runTrial(ctx, width, letters, index) {
  const seed = trialSeedOf(ctx.seed, width, letters, index);
  const next = mulberry32(seed);
  const span = ctx.letters.length - letters + 1;
  const start = Math.floor(next() * span);
  const plain = ctx.letters.slice(start, start + letters);
  const order = shuffledOrder(width, next);
  const keyword = ctx.keywordForOrder(order);
  if (!sameOrder(ctx.columnarOrderFromKeyword(keyword), order)) {
    throw new Error(`keywordForOrder does not round-trip for width ${width}`);
  }
  const cipher = ctx.columnarEncrypt(plain, keyword);
  if (ctx.columnarDecrypt(cipher, keyword) !== plain) {
    throw new Error(
      `columnar round trip failed at width ${width}, ${letters} letters`,
    );
  }

  const started = performance.now();
  const entries = ctx.columnarWidthSearch(cipher, seed, ctx.scoreFn);
  const widthExact = entries[0] !== undefined && entries[0].width === width;
  const found = ctx.columnarOrderSearch(cipher, width, seed, ctx.scoreFn);
  const reading = ctx.columnarDecrypt(cipher, ctx.keywordForOrder(found.order));
  const orderExact = reading === plain;
  let missCause = null;
  if (!orderExact) {
    const truth = ctx.scoreFn(indicesOf(plain));
    const searched = ctx.scoreFn(indicesOf(reading));
    missCause = searched > truth ? "scoringMiss" : "searchMiss";
  }
  return {
    width,
    letters,
    index,
    seed,
    widthExact,
    orderExact,
    missCause,
    ms: Math.round(performance.now() - started),
  };
}

function isAlive(pid) {
  if (!Number.isInteger(pid) || pid <= 0) return false;
  try {
    process.kill(pid, 0);
    return true;
  } catch (error) {
    return error.code === "EPERM";
  }
}

// Takes the unit's claim. An existing claim is taken over only when its process has exited.
function claimUnit(unit) {
  mkdirSync(join(unit.claim, ".."), { recursive: true });
  const tryCreate = () => {
    try {
      const fd = openSync(unit.claim, "wx");
      writeSync(fd, String(process.pid));
      closeSync(fd);
      return true;
    } catch (error) {
      if (error.code === "EEXIST") return false;
      throw error;
    }
  };
  if (tryCreate()) return true;
  const holder = Number(readFileSync(unit.claim, "utf8"));
  if (isAlive(holder)) return false;
  try {
    unlinkSync(unit.claim);
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }
  return tryCreate();
}

function releaseUnit(unit) {
  rmSync(unit.claim, { force: true });
}

function writeTrial(unit, record) {
  mkdirSync(join(unit.path, ".."), { recursive: true });
  const tmp = `${unit.path}.tmp-${process.pid}`;
  writeFileSync(tmp, `${JSON.stringify(record)}\n`, "utf8");
  renameSync(tmp, unit.path);
}

function readTrial(unit) {
  return JSON.parse(readFileSync(unit.path, "utf8"));
}

async function loadContext(corpusPath, seed, scorer) {
  const { text, sha256 } = checkCorpus(corpusPath);
  if (sha256 !== COLUMNAR_CORPUS_SHA256) {
    throw new Error(
      "corpus SHA-256 does not match COLUMNAR_CORPUS_SHA256 (the Pride and Prejudice eBook 1342 text)",
    );
  }
  const letters = corpusLetters(text);
  if (letters.length < Math.max(...LENGTHS) + 1) {
    throw new Error("corpus has too few letters between the markers");
  }
  const engine = await loadEngine(
    "app/algorithms/columnar-transposition/attacks/anagramSearch.ts",
  );
  const columnar = await loadEngine("app/engine/columnar.ts");
  // The quadgram table is loaded for the quadgram run only. The letter pair run needs no table.
  let scoreFn;
  if (scorer === "digram") {
    const digram = await loadEngine("app/analysis/digramScore.ts");
    scoreFn = digram.digramScore;
  } else {
    const quadgrams = await loadEngine(
      "app/algorithms/substitution/quadgrams.ts",
    );
    const binary = new Uint8Array(
      readFileSync(
        resolve(REPO_ROOT, "app/analysis/data/english-quadgrams.q8"),
      ),
    );
    const meta = JSON.parse(
      readFileSync(
        resolve(REPO_ROOT, "app/analysis/data/english-quadgrams.meta.json"),
        "utf8",
      ),
    );
    scoreFn = quadgrams.loadQuadgrams(binary, meta);
  }
  return {
    seed,
    sha256,
    corpusLetters: letters.length,
    letters,
    scoreFn,
    keywordForOrder: engine.keywordForOrder,
    columnarWidthSearch: engine.columnarWidthSearch,
    columnarOrderSearch: engine.columnarOrderSearch,
    columnarEncrypt: columnar.columnarEncrypt,
    columnarDecrypt: columnar.columnarDecrypt,
    columnarOrderFromKeyword: columnar.columnarOrderFromKeyword,
  };
}

async function runWorker(args, resultDir) {
  const ctx = await loadContext(args.corpus, args.seed, args.scorer);
  const units = unitsOf(resultDir, args.onlyWidth);
  const started = Date.now();
  let done = 0;
  for (const unit of units) {
    if (args.maxTrials !== null && done >= args.maxTrials) break;
    if (existsSync(unit.path)) continue;
    if (!claimUnit(unit)) continue;
    try {
      if (existsSync(unit.path)) continue;
      const record = runTrial(ctx, unit.width, unit.letters, unit.index);
      writeTrial(unit, record);
      done++;
    } finally {
      releaseUnit(unit);
    }
  }
  const seconds = Math.round((Date.now() - started) / 1000);
  process.stdout.write(
    `part ${args.part} of ${args.of}: ${done} trials in ${seconds} s\n`,
  );
  return 0;
}

function assemble(args, resultDir) {
  const units = unitsOf(resultDir);
  const missing = units.filter((unit) => !existsSync(unit.path));
  if (missing.length > 0) {
    throw new Error(
      `assemble: ${missing.length} of ${units.length} trials are missing; first missing ${missing[0].key}. Run the workers until every trial has a result.`,
    );
  }
  const rows = [];
  for (const width of WIDTHS) {
    for (const letters of LENGTHS) {
      const cell = units.filter(
        (unit) => unit.width === width && unit.letters === letters,
      );
      const records = cell.map(readTrial);
      for (const record of records) {
        if (
          record.seed !==
          trialSeedOf(args.seed, record.width, record.letters, record.index)
        ) {
          throw new Error(
            `assemble: trial ${record.width}/${record.letters}/${record.index} was measured with another seed; use --seed ${args.seed} only on this run's folder`,
          );
        }
      }
      if (records.length !== TEXTS) {
        throw new Error(
          `assemble: width ${width} at ${letters} letters has ${records.length} texts, not ${TEXTS}`,
        );
      }
      const widthSuccesses = records.filter((r) => r.widthExact).length;
      const orderSuccesses = records.filter((r) => r.orderExact).length;
      const searchMiss = records.filter(
        (r) => r.missCause === "searchMiss",
      ).length;
      const scoringMiss = records.filter(
        (r) => r.missCause === "scoringMiss",
      ).length;
      if (orderSuccesses + searchMiss + scoringMiss !== TEXTS) {
        throw new Error(
          `assemble: width ${width} at ${letters} letters: the order misses do not add up`,
        );
      }
      rows.push({
        width,
        letters,
        texts: TEXTS,
        widthSuccesses,
        widthRate: rateOf(widthSuccesses, TEXTS),
        orderSuccesses,
        orderRate: rateOf(orderSuccesses, TEXTS),
        searchMiss,
        scoringMiss,
      });
    }
  }
  return rows;
}

async function main() {
  const argv = process.argv.slice(2);
  // The corpus check comes first, so a missing corpus refuses before any other work.
  const corpusPath = corpusPathOf(argv);
  const args = parseArguments(argv);
  args.corpus = corpusPath;
  const resultDir = resultDirOf(args.scorer);
  if (args.dryCells) {
    const ctx = await loadContext(args.corpus, args.seed, args.scorer);
    const cells = WIDTHS.length * LENGTHS.length;
    process.stdout.write(
      `${cells} cells, ${cells * TEXTS} trials; corpus ${ctx.sha256.slice(0, 12)}, ${ctx.corpusLetters} letters\n`,
    );
    return 0;
  }
  if (args.assemble) {
    const ctx = await loadContext(args.corpus, args.seed, args.scorer);
    const rows = assemble(args, resultDir);
    const json = {
      source: {
        ...SOURCE,
        corpusSha256: ctx.sha256,
        corpusLetters: ctx.corpusLetters,
      },
      seed: args.seed,
      asOf: args.date,
      measure: args.scorer === "digram" ? MEASURE_DIGRAM : MEASURE,
      rows,
    };
    writeResult(OUT_PATHS[args.scorer], json);
    for (const row of rows) {
      process.stdout.write(
        `width ${row.width} at ${row.letters}: width ${row.widthSuccesses}/${TEXTS}, order ${row.orderSuccesses}/${TEXTS}, searchMiss ${row.searchMiss}, scoringMiss ${row.scoringMiss}\n`,
      );
    }
    return 0;
  }
  return runWorker(args, resultDir);
}

void runMain(main);
