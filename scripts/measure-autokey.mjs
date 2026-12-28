#!/usr/bin/env node
// Measures how often the product Autokey attacks recover the primer, at each primer length and text
// length, and writes app/algorithms/autokey/attacks/reliability.json. Every attack is the page's own code:
// primerHillClimb and PRIMER_RESTARTS (attacks/primerHillClimb.ts), probableWordAttack (attacks/probableWord.ts),
// perChainChi (attacks/perChain.ts) and autokeyEncrypt (app/engine/autokey.ts), loaded with loadEngine.
// The quadgram table is app/analysis/data/english-quadgrams.q8 with its meta record, as the worker loads it.
//
// Usage, one part of the cells (run up to four parts side by side):
//   node scripts/measure-autokey.mjs --corpus PATH --date YYYY-MM-DD --seed N [--part I --of K] [--fresh]
// Usage, combine the complete cells of every part into the committed file:
//   node scripts/measure-autokey.mjs --assemble --corpus PATH --date YYYY-MM-DD --seed N
// Usage, print the cell list (no corpus is read):
//   node scripts/measure-autokey.mjs --dry-cells [--part I --of K]
//
// --corpus may be replaced by CORPUS_FILE in the environment. The corpus is the local text of Pride and
// Prejudice (Project Gutenberg eBook 1342). Its path is an input only and is never written; only its sha256
// is recorded. The script refuses any corpus whose sha256 differs from CORPUS_SHA256 below.
//
// Cells. Four groups, in this order, so the cell ids and the part split are stable:
//   primer-hill-climb:            text lengths 50, 100, 200, 400 by primer length 1 to 12 (48 cells)
//   primer-hill-climb-try-all:    text lengths 50, 100, 200, 400 (4 cells)
//   probable-word:                text lengths 50, 100, 200, 400 by primer length 1 to 12 (48 cells)
//   per-chain-chi:                text lengths 50, 100, 200, 400 by primer length 1, 2, 4, 5, 7, 8, 11, 12 (32 cells)
// Each cell has TEXTS (20) texts. Cell index i belongs to part (i mod K) + 1 with --part and --of.
//
// Method. Text t of a cell is the first N letters of a span of the corpus, drawn from a generator seeded by
// the run seed, the text length, the primer label and t. The primer is drawn from the same generator as
// uppercase letters. For the try-all cells, text t has primer length (t mod 12) + 1. Every cell is run
// completely (all 20 texts) or not at all. A part writes one JSON line per completed cell to the scratch
// directory <git dir>/phase4-measure/autokey (not committed). A cell already in that directory is skipped
// unless --fresh is given.
//
// Success, per method:
//   primer-hill-climb: primerHillClimb with lengths [k]; success when bestPrimer is the true primer.
//   primer-hill-climb-try-all: primerHillClimb over lengths 1 to 12; success when the top ranked primer is
//     the true primer with the true length.
//   probable-word: probableWordAttack with the first 11 letters of the sample as the word and the true
//     primer length; success when found with the true primer. A refusal is a failure and is counted.
//   per-chain-chi: perChainChi at the true primer length; success when its primer is the true primer.
//     This method is toy-only; the page says so.
//
// Combine checks (assemble). Every line must come from the same corpus, seed and date. Each cell id must
// appear exactly once with TEXTS texts, and every cell in the list must be present. Nothing is written
// unless every check passes.
import { execFileSync } from "node:child_process";
import {
  appendFileSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
} from "node:fs";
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

export const CORPUS_SHA256 =
  "db9ada266958b1876bb95abedc2e9531813daafcb2ff9c6cf1218d1bfe856883";
export const TEXTS = 20;
const LENGTHS = [50, 100, 200, 400];
const PRIMERS = Array.from({ length: 12 }, (_, i) => i + 1);
const PER_CHAIN_PRIMERS = [1, 2, 4, 5, 7, 8, 11, 12];
const WORD_LETTERS = 11;
const TRY_ALL_PRIMER_CYCLE = 12;

const METHOD = {
  climb: "primer-hill-climb",
  tryAll: "primer-hill-climb-try-all",
  word: "probable-word",
  chain: "per-chain-chi",
};

const Q8_PATH = resolve(REPO_ROOT, "app/analysis/data/english-quadgrams.q8");
const META_PATH = resolve(
  REPO_ROOT,
  "app/analysis/data/english-quadgrams.meta.json",
);
const OUT_PATH = resolve(
  REPO_ROOT,
  "app/algorithms/autokey/attacks/reliability.json",
);
const SOURCE = {
  title: "Pride and Prejudice",
  author: "Jane Austen",
  url: "https://www.gutenberg.org/cache/epub/1342/pg1342.txt",
  licence: "Public domain in the USA, Project Gutenberg eBook 1342",
  retrieved: "2026-12-24",
};

const usageText =
  "usage: node scripts/measure-autokey.mjs --corpus PATH --date YYYY-MM-DD --seed N [--part I --of K] [--fresh]\n" +
  "       node scripts/measure-autokey.mjs --assemble --corpus PATH --date YYYY-MM-DD --seed N\n" +
  "       node scripts/measure-autokey.mjs --dry-cells [--part I --of K]";

function usage(message) {
  return new Error(`${message}\n${usageText}`);
}

// The full cell list, in the fixed order described above. Each cell carries its index.
export function cellList() {
  const cells = [];
  const add = (method, letters, primer) => {
    cells.push({ index: cells.length, method, letters, primer });
  };
  for (const letters of LENGTHS) {
    for (const primer of PRIMERS) add(METHOD.climb, letters, primer);
  }
  for (const letters of LENGTHS) add(METHOD.tryAll, letters, null);
  for (const letters of LENGTHS) {
    for (const primer of PRIMERS) add(METHOD.word, letters, primer);
  }
  for (const letters of LENGTHS) {
    for (const primer of PER_CHAIN_PRIMERS) add(METHOD.chain, letters, primer);
  }
  return cells.map((cell) => ({ ...cell, id: cellId(cell) }));
}

function cellId(cell) {
  const primer =
    cell.primer === null ? "all" : `P${String(cell.primer).padStart(2, "0")}`;
  return `${cell.method}/L${cell.letters}/${primer}`;
}

// FNV-1a over the text, so each text gets a stable seed from its label.
function hash32(text) {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h >>> 0;
}

// The cells this part runs: index mod K equals I minus 1.
function selectCells(cells, args) {
  return cells.filter((cell) => cell.index % args.of === args.part - 1);
}

// The scratch directory inside the git directory of this worktree. It is never committed.
function scratchDir() {
  const gitDir = execFileSync("git", ["rev-parse", "--git-dir"], {
    cwd: REPO_ROOT,
    encoding: "utf8",
  }).trim();
  return join(resolve(REPO_ROOT, gitDir), "phase4-measure", "autokey");
}

function parseArguments(argv) {
  const options = parseOptions(argv, {
    valueNames: ["corpus", "date", "seed", "part", "of"],
    flagNames: ["assemble", "dry-cells", "fresh"],
  });
  const part = options.part === undefined ? 1 : Number(options.part);
  const of = options.of === undefined ? 1 : Number(options.of);
  if (!Number.isInteger(of) || of < 1) {
    throw usage("--of must be a whole number of at least 1");
  }
  if (!Number.isInteger(part) || part < 1 || part > of) {
    throw usage("--part must be a whole number from 1 to --of");
  }
  const args = { ...options, part, of };
  if (options["dry-cells"]) return args;
  if (options.date === undefined) throw usage("--date YYYY-MM-DD is required");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(options.date)) {
    throw usage("--date must be YYYY-MM-DD");
  }
  if (options.seed === undefined) throw usage("--seed N is required");
  const seed = Number(options.seed);
  if (!Number.isInteger(seed) || seed < 0) {
    throw usage("--seed must be a whole number from 0 up");
  }
  args.seed = seed;
  args.corpusPath = options.corpus ?? process.env.CORPUS_FILE;
  return args;
}

// The product modules, loaded once. The quadgram table is read as the worker reads it.
async function loadContext(corpusPath) {
  const check = checkCorpus(corpusPath);
  if (check.sha256 !== CORPUS_SHA256) {
    throw new Error(
      "corpus sha256 differs from the committed constant: refusing to measure",
    );
  }
  const hill = await loadEngine(
    "app/algorithms/autokey/attacks/primerHillClimb.ts",
  );
  const word = await loadEngine(
    "app/algorithms/autokey/attacks/probableWord.ts",
  );
  const chain = await loadEngine("app/algorithms/autokey/attacks/perChain.ts");
  const engine = await loadEngine("app/engine/autokey.ts");
  return {
    letters: corpusLetters(check.text),
    corpusSha256: check.sha256,
    corpusBytes: check.bytes,
    primerHillClimb: hill.primerHillClimb,
    restarts: hill.PRIMER_RESTARTS,
    probableWordAttack: word.probableWordAttack,
    perChainChi: chain.perChainChi,
    autokeyEncrypt: engine.autokeyEncrypt,
    binary: new Uint8Array(readFileSync(Q8_PATH)),
    meta: JSON.parse(readFileSync(META_PATH, "utf8")),
  };
}

// Runs a whole climb generator and returns its result.
function climbResult(ctx, ciphertext, lengths, seed) {
  const run = ctx.primerHillClimb({
    ciphertext,
    seed,
    lengths,
    binary: ctx.binary,
    meta: ctx.meta,
  });
  let step = run.next();
  while (!step.done) step = run.next();
  return step.value;
}

// Runs one cell over its TEXTS texts. Every text is drawn from its own seeded generator.
function runCell(ctx, cell) {
  const started = Date.now();
  let successes = 0;
  let refusals = 0;
  const primerLabel = cell.primer === null ? "all" : String(cell.primer);
  for (let t = 0; t < TEXTS; t++) {
    const rng = mulberry32(
      hash32(`sample|${cell.letters}|${primerLabel}|${t}`),
    );
    const start = Math.floor(rng() * (ctx.letters.length - cell.letters + 1));
    const plain = ctx.letters.slice(start, start + cell.letters);
    const primerLength =
      cell.primer === null ? (t % TRY_ALL_PRIMER_CYCLE) + 1 : cell.primer;
    let primer = "";
    for (let j = 0; j < primerLength; j++) {
      primer += String.fromCharCode(65 + Math.floor(rng() * 26));
    }
    const searchSeed = Math.floor(rng() * 4294967296);
    const ciphertext = ctx.autokeyEncrypt(plain, primer);

    if (cell.method === METHOD.climb) {
      const result = climbResult(ctx, ciphertext, [primerLength], searchSeed);
      if (result.bestPrimer === primer) successes += 1;
    } else if (cell.method === METHOD.tryAll) {
      const result = climbResult(ctx, ciphertext, undefined, searchSeed);
      const top = result.ranked[0];
      if (
        top !== undefined &&
        top.length === primerLength &&
        top.primer === primer
      ) {
        successes += 1;
      }
    } else if (cell.method === METHOD.word) {
      const outcome = ctx.probableWordAttack(
        ciphertext,
        plain.slice(0, WORD_LETTERS),
        primerLength,
      );
      if (outcome.status === "refused") {
        refusals += 1;
      } else if (outcome.primer === primer) {
        successes += 1;
      }
    } else {
      const result = ctx.perChainChi(ciphertext, primerLength);
      if (result.primer === primer) successes += 1;
    }
  }
  const record = {
    cellId: cell.id,
    index: cell.index,
    method: cell.method,
    primerLength: cell.primer,
    letters: cell.letters,
    texts: TEXTS,
    successes,
    rate: successes / TEXTS,
  };
  if (cell.method === METHOD.word) record.refusals = refusals;
  record.seconds = Math.round((Date.now() - started) / 100) / 10;
  return record;
}

function describeCell(cell) {
  return `${cell.id} (${cell.letters} letters, ${cell.primer ?? "primer 1 to 12"})`;
}

async function runPart(args) {
  const ctx = await loadContext(args.corpusPath);
  const cells = selectCells(cellList(), args);
  const dir = scratchDir();
  mkdirSync(dir, { recursive: true });
  const file = join(dir, `part-${args.part}-of-${args.of}.jsonl`);
  if (args.fresh && existsSync(file)) rmSync(file);
  const done = new Set();
  if (existsSync(file)) {
    for (const line of readFileSync(file, "utf8").split("\n")) {
      if (line.trim() === "") continue;
      const record = JSON.parse(line);
      if (record.seed !== args.seed || record.date !== args.date) {
        throw new Error(
          "the scratch directory holds cells from another seed or date: rerun with --fresh",
        );
      }
      done.add(record.cellId);
    }
  }
  process.stderr.write(
    `part ${args.part} of ${args.of}: ${cells.length} cells, ${done.size} already complete\n`,
  );
  for (const cell of cells) {
    if (done.has(cell.id)) continue;
    const record = runCell(ctx, cell);
    const line = {
      ...record,
      seed: args.seed,
      date: args.date,
      corpusSha256: ctx.corpusSha256,
    };
    appendFileSync(file, `${JSON.stringify(line)}\n`, "utf8");
    process.stderr.write(
      `${describeCell(cell)}: ${record.successes} of ${TEXTS} in ${record.seconds} s\n`,
    );
  }
  return 0;
}

function readLines(dir) {
  if (!existsSync(dir)) {
    throw new Error("no part files found: run the parts first");
  }
  const records = [];
  for (const name of readdirSync(dir).sort()) {
    if (!name.endsWith(".jsonl")) continue;
    for (const line of readFileSync(join(dir, name), "utf8").split("\n")) {
      if (line.trim() !== "") records.push(JSON.parse(line));
    }
  }
  return records;
}

async function assemble(args) {
  const ctx = await loadContext(args.corpusPath);
  const cells = cellList();
  const records = readLines(scratchDir());
  const byId = new Map();
  for (const record of records) {
    if (record.seed !== args.seed || record.date !== args.date) {
      throw new Error("a part was measured with another seed or date");
    }
    if (record.corpusSha256 !== ctx.corpusSha256) {
      throw new Error("a part was measured from a different corpus");
    }
    if (byId.has(record.cellId)) {
      throw new Error(`cell ${record.cellId} appears more than once`);
    }
    byId.set(record.cellId, record);
  }
  const rows = [];
  for (const cell of cells) {
    const record = byId.get(cell.id);
    if (record === undefined) {
      throw new Error(`cell ${cell.id} is missing: its part has not finished`);
    }
    if (record.texts !== TEXTS) {
      throw new Error(
        `cell ${cell.id} has ${record.texts} texts, not ${TEXTS}`,
      );
    }
    if (record.successes < 0 || record.successes > TEXTS) {
      throw new Error(`cell ${cell.id} has an impossible success count`);
    }
    const row = {
      method: record.method,
      primerLength: record.primerLength,
      letters: record.letters,
      texts: record.texts,
      successes: record.successes,
      rate: record.rate,
    };
    if (record.method === METHOD.word) row.refusals = record.refusals;
    rows.push(row);
  }
  if (byId.size !== cells.length) {
    throw new Error("the part files hold cells outside the cell list");
  }
  const json = {
    source: {
      ...SOURCE,
      corpusSha256: ctx.corpusSha256,
      corpusLetters: ctx.letters.length,
    },
    asOf: args.date,
    measured: args.date,
    seed: args.seed,
    texts: TEXTS,
    restarts: ctx.restarts,
    measure: {
      [METHOD.climb]:
        "primerHillClimb (app/algorithms/autokey/attacks/primerHillClimb.ts) with lengths [k] and the page's restart budget; success when bestPrimer equals the true primer",
      [METHOD.tryAll]:
        "primerHillClimb over lengths 1 to 12; text t has primer length (t mod 12) + 1; success when the top ranked primer equals the true primer with the true length",
      [METHOD.word]:
        "probableWordAttack (app/algorithms/autokey/attacks/probableWord.ts) with the first 11 letters of the sample as the word and the true primer length; success when found with the true primer; a refusal is a failure and is counted in refusals",
      [METHOD.chain]:
        "perChainChi (app/algorithms/autokey/attacks/perChain.ts) at the true primer length; success when its primer equals the true primer. Toy-only",
      sampling:
        "text t of a cell is the first N letters of a span of the corpus letters, with the start drawn from a generator seeded from the run seed, the text length, the primer label and t; the primer is drawn from the same generator",
      script: "scripts/measure-autokey.mjs",
    },
    rows,
  };
  writeResult(OUT_PATH, json);
  return 0;
}

async function main() {
  const args = parseArguments(process.argv.slice(2));
  if (args["dry-cells"]) {
    const all = cellList();
    const selected = selectCells(all, args);
    process.stdout.write(
      `${all.length} cells in total; part ${args.part} of ${args.of} runs ${selected.length}\n`,
    );
    for (const cell of selected) {
      process.stdout.write(`${cell.index}\t${cell.id}\n`);
    }
    return 0;
  }
  if (args.corpusPath === undefined) {
    throw usage("--corpus PATH is required, or set CORPUS_FILE");
  }
  if (args.assemble) return assemble(args);
  return runPart(args);
}

void runMain(main);
