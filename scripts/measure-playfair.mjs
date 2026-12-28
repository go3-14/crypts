#!/usr/bin/env node
// Measures how often the Playfair annealing search recovers the plaintext at each fixed budget and text
// length. It writes the chosen budget and the bands to app/algorithms/playfair/attacks/reliability.json.
// The search is the product's (app/engine/playfair-search.ts), the cipher is the product's
// (app/engine/playfair.ts), and the quadgram and digram scores are the product's. Nothing is copied.
//
// Usage, one part of the measurement (parts are 1-based, part I of K):
//   node scripts/measure-playfair.mjs --corpus PATH --date YYYY-MM-DD --seed N \
//     [--scorer quadgram|digram] [--budget W] [--length L] [--texts N] [--part I --of K] [--out-dir DIR] [--fresh]
// Usage, read the part files, print the band table and the smallest budget that matches the 15 second column:
//   node scripts/measure-playfair.mjs --select [--out-dir DIR]
// Usage, write the committed file once the budget has been chosen from --select:
//   node scripts/measure-playfair.mjs --assemble --corpus PATH --date YYYY-MM-DD --seed N --chosen W \
//     [--out-dir DIR] [--out PATH]
// Usage, print the cell and run counts without measuring:
//   node scripts/measure-playfair.mjs --dry-cells --corpus PATH
//
// --corpus may be replaced by CORPUS_FILE in the environment. Only the corpus sha256 is recorded.
//
// Method. Text t of length L is the first L letters of the playfair preparation of a corpus window, so the
// ciphertext has exactly L letters. The window start, the random 25 letter square (used as the keyword) and the
// search seed all come from a generator seeded from the run seed, L and t, as in the research trial m1. So a
// text is the same at every budget, and the parts give the same counts as one run. The annealing runs
// ceil(budget / L) iterations, the count the page uses for a text of L letters.
//
// Budgets are letter-iteration counts W. The quadgram scorer runs at every candidate budget. The digram
// (letter-pair) scorer runs only at the chosen budget, and its bands are text only.
//
// Success. The best square found decrypts the ciphertext to exactly the prepared plaintext. Two squares that
// decrypt the same text both count.
//
// Column rule. The smallest candidate whose quadgram bands match the 15 second column wins: 100 letters
// Often fails (below 0.5), and 200, 300, 400, 600 and 1000 letters Usually works (at least 0.9).
//
// Each finished run is appended as one JSON line to its part file in the output directory, so a stopped run
// goes on where it stopped. A cell is complete only when all of its texts are present.
import { execFileSync } from "node:child_process";
import {
  appendFileSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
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

const Q8_PATH = resolve(REPO_ROOT, "app/analysis/data/english-quadgrams.q8");
const META_PATH = resolve(
  REPO_ROOT,
  "app/analysis/data/english-quadgrams.meta.json",
);
const DEFAULT_OUT = resolve(
  REPO_ROOT,
  "app/algorithms/playfair/attacks/reliability.json",
);
const SOURCE = {
  title: "Pride and Prejudice",
  author: "Jane Austen",
  url: "https://www.gutenberg.org/cache/epub/1342/pg1342.txt",
  licence: "Public domain in the USA, Project Gutenberg eBook 1342",
  retrieved: "2026-12-24",
};

const BUDGETS = [500000000, 1000000000, 1500000000, 2000000000];
const LENGTHS = [100, 200, 300, 400, 600, 1000];
const SCORERS = ["quadgram", "digram"];
const TEXTS = 20;
const COLUMN_RULE_LENGTHS = {
  often: [100],
  usually: [200, 300, 400, 600, 1000],
};
const SEARCH_SEED_MIX = 0x9e3779b9;
const KEY_SEED_MIX = 0x5bd1e995;
const PLAYFAIR_J = 9;
const SQUARE_LETTERS = 25;
const WINDOW_FACTOR = 1.3;
const WINDOW_PAD = 4;

const USAGE =
  "usage: node scripts/measure-playfair.mjs --corpus PATH --date YYYY-MM-DD --seed N [--scorer quadgram|digram] [--budget W] [--length L] [--texts N] [--part I --of K] [--out-dir DIR] [--fresh]\n" +
  "       node scripts/measure-playfair.mjs --select [--out-dir DIR]\n" +
  "       node scripts/measure-playfair.mjs --assemble --corpus PATH --date YYYY-MM-DD --seed N --chosen W [--out-dir DIR] [--out PATH]\n" +
  "       node scripts/measure-playfair.mjs --dry-cells --corpus PATH [--budget W]";

function usage(message) {
  return new Error(`${message}\n${USAGE}`);
}

function parseArguments(argv) {
  const options = parseOptions(argv, {
    valueNames: [
      "corpus",
      "date",
      "seed",
      "scorer",
      "budget",
      "length",
      "texts",
      "part",
      "of",
      "out-dir",
      "out",
      "chosen",
    ],
    flagNames: ["select", "assemble", "dry-cells", "fresh", "override"],
  });
  const modes = ["select", "assemble", "dry-cells"].filter(
    (name) => options[name],
  );
  if (modes.length > 1)
    throw usage("choose one of --select, --assemble or --dry-cells");
  const mode = modes[0] ?? "measure";
  const outDir =
    options["out-dir"] === undefined
      ? defaultOutDir()
      : resolve(options["out-dir"]);
  const budgetOption = numberOption(options.budget, "budget");
  if (budgetOption !== undefined && !BUDGETS.includes(budgetOption)) {
    throw usage(`--budget must be one of ${BUDGETS.join(", ")}`);
  }
  const lengthOption = numberOption(options.length, "length");
  if (lengthOption !== undefined && !LENGTHS.includes(lengthOption)) {
    throw usage(`--length must be one of ${LENGTHS.join(", ")}`);
  }
  const scorer = options.scorer ?? "quadgram";
  if (!SCORERS.includes(scorer))
    throw usage("--scorer must be quadgram or digram");
  const parsed = {
    mode,
    outDir,
    scorer,
    budget: budgetOption,
    length: lengthOption,
    out: options.out === undefined ? DEFAULT_OUT : resolve(options.out),
    fresh: options.fresh,
    texts: TEXTS,
    part: 1,
    of: 1,
  };
  if (mode === "select" || mode === "dry-cells") return parsed;
  if (options.date === undefined || !/^\d{4}-\d{2}-\d{2}$/.test(options.date)) {
    throw usage("--date must be given as YYYY-MM-DD");
  }
  if (options.seed === undefined || !/^\d+$/.test(options.seed)) {
    throw usage("--seed must be a whole number");
  }
  parsed.date = options.date;
  parsed.seed = Number(options.seed);
  if (mode === "assemble") {
    const chosen = numberOption(options.chosen, "chosen");
    if (chosen !== undefined && !BUDGETS.includes(chosen)) {
      throw usage(`--chosen must be one of ${BUDGETS.join(", ")}`);
    }
    // --length rewrites one length of the committed file and keeps its chosen budget, so --chosen is optional then.
    if (chosen === undefined && options.length === undefined) {
      throw usage(`--assemble needs --chosen, one of ${BUDGETS.join(", ")}`);
    }
    parsed.chosen = chosen;
    parsed.override = options.override;
    return parsed;
  }
  const texts = numberOption(options.texts, "texts") ?? TEXTS;
  if (!Number.isInteger(texts) || texts < 1 || texts > TEXTS) {
    throw usage(`--texts must be from 1 to ${TEXTS}`);
  }
  parsed.texts = texts;
  const part = numberOption(options.part, "part") ?? 1;
  const of = numberOption(options.of, "of") ?? 1;
  if (!Number.isInteger(of) || of < 1) throw usage("--of must be at least 1");
  if (!Number.isInteger(part) || part < 1 || part > of) {
    throw usage("--part must be from 1 to --of");
  }
  parsed.part = part;
  parsed.of = of;
  if (parsed.scorer === "digram" && parsed.budget === undefined) {
    throw usage(
      "the digram scorer runs only at the chosen budget: pass --budget W",
    );
  }
  return parsed;
}

function numberOption(value, name) {
  if (value === undefined) return undefined;
  if (!/^\d+$/.test(value)) throw usage(`--${name} must be a whole number`);
  return Number(value);
}

// The default output folder is inside the git directory, so the part files are never committed.
function defaultOutDir() {
  const gitDir = execFileSync("git", ["rev-parse", "--git-dir"], {
    cwd: REPO_ROOT,
    encoding: "utf8",
  }).trim();
  return resolve(REPO_ROOT, gitDir, "phase4-measure", "playfair");
}

// The corpus path: the value after --corpus, else CORPUS_FILE. Read before the other checks, so a missing
// corpus refuses first.
function corpusPathOf(argv) {
  const index = argv.indexOf("--corpus");
  if (index >= 0) return argv[index + 1];
  return process.env.CORPUS_FILE;
}

// The seed of one text. The research trial m1 rule: run seed times 1000003, plus L times 7919, plus t.
function runSeed(seed, length, text) {
  return seed * 1000003 + length * 7919 + text;
}

// The run list for one scorer. Each run has a key, and a cost that is its budget (the letter-iterations,
// which set its time).
function runsFor(options) {
  const budgets =
    options.scorer === "digram"
      ? [options.budget]
      : options.budget === undefined
        ? BUDGETS
        : [options.budget];
  const lengths = options.length === undefined ? LENGTHS : [options.length];
  const runs = [];
  for (const budget of budgets) {
    for (const length of lengths) {
      for (let text = 0; text < options.texts; text++) {
        runs.push({
          key: runKey(options.scorer, budget, length, text),
          scorer: options.scorer,
          budget,
          length,
          text,
          cost: budget,
        });
      }
    }
  }
  return runs;
}

function runKey(scorer, budget, length, text) {
  return `${scorer}|${budget}|${length}|${text}`;
}

// Spreads the runs over the parts by longest processing time: each run, the costliest first, goes to the part
// with the least cost so far. The split is deterministic for a given run list and part count.
function ownersOf(runs, parts) {
  const order = [...runs].sort((a, b) => b.cost - a.cost);
  const load = new Array(parts).fill(0);
  const owner = new Map();
  for (const run of order) {
    let best = 0;
    for (let part = 1; part < parts; part++) {
      if (load[part] < load[best]) best = part;
    }
    load[best] += run.cost;
    owner.set(run.key, best + 1);
  }
  return owner;
}

function partFileName(scorer, part, of) {
  return `${scorer}-part-${part}-of-${of}.jsonl`;
}

// Every record from every part file in the folder.
function readRecords(dir) {
  if (!existsSync(dir)) return [];
  const records = [];
  for (const name of readdirSync(dir)) {
    if (!name.endsWith(".jsonl")) continue;
    const lines = readFileSync(join(dir, name), "utf8").split("\n");
    for (const line of lines) {
      if (line.trim() === "") continue;
      records.push(JSON.parse(line));
    }
  }
  return records;
}

function randomSquare(rng) {
  const pool = [];
  for (let code = 0; code < 26; code++) {
    if (code !== PLAYFAIR_J) pool.push(code);
  }
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const held = pool[i];
    pool[i] = pool[j];
    pool[j] = held;
  }
  return pool.map((code) => String.fromCharCode(65 + code)).join("");
}

// Builds one text and runs one search. Returns the run record.
function measureRun(run, context) {
  const {
    engines,
    letters,
    seed,
    corpusSha256,
    date,
    quadgramScore,
    digramScore,
  } = context;
  const { playfairPrepare, playfairEncrypt, playfairDecrypt } =
    engines.playfair;
  const { anneal, ciphertextCodes, playfairIterations } = engines.search;
  const runSeedValue = runSeed(seed, run.length, run.text);
  const rng = mulberry32(runSeedValue);
  const span = Math.floor(rng() * (letters.length - 2 * run.length));
  const window = letters.slice(
    span,
    span + Math.ceil(run.length * WINDOW_FACTOR) + WINDOW_PAD,
  );
  const keyword = randomSquare(mulberry32((runSeedValue ^ KEY_SEED_MIX) >>> 0));
  const prepared = playfairPrepare(window).join("").slice(0, run.length);
  if (prepared.length !== run.length) {
    throw new Error("the corpus window is too short for this length");
  }
  const ciphertext = playfairEncrypt(prepared, keyword);
  const codes = ciphertextCodes(ciphertext);
  const iterations = playfairIterations(codes.length, run.budget);
  const scoreFn = run.scorer === "quadgram" ? quadgramScore : digramScore;
  const started = performance.now();
  const result = anneal(
    Uint8Array.from(codes),
    scoreFn,
    (runSeedValue ^ SEARCH_SEED_MIX) >>> 0,
    iterations,
  );
  const ms = Math.round(performance.now() - started);
  const decrypted = playfairDecrypt(ciphertext, result.square);
  return {
    key: run.key,
    scorer: run.scorer,
    budget: run.budget,
    length: run.length,
    text: run.text,
    success: decrypted === prepared,
    ciphertextLetters: codes.length,
    iterations,
    bestScore: Math.round(result.score * 10000) / 10000,
    ms,
    seed: runSeedValue,
    date,
    seedRun: seed,
    corpusSha256,
    at: new Date().toISOString(),
    script: "scripts/measure-playfair.mjs",
  };
}

async function loadEngines() {
  return {
    playfair: await loadEngine("app/engine/playfair.ts"),
    search: await loadEngine("app/engine/playfair-search.ts"),
    quadgrams: await loadEngine("app/algorithms/substitution/quadgrams.ts"),
    bigram: await loadEngine("app/analysis/bigram.ts"),
    reliability: await loadEngine("app/attacks/reliabilityLookup.ts"),
  };
}

function digramScorerOf(engines) {
  const { logProbability } = engines.bigram;
  return (plain) => {
    let total = 0;
    for (let i = 1; i < plain.length; i++) {
      total += logProbability(plain[i - 1] ?? 0, plain[i] ?? 0);
    }
    return total;
  };
}

// Counts the cells and runs of the plan without measuring. The digram scorer is counted only when its budget
// is given, because it runs at the chosen budget only.
function dryCellsMode(options) {
  const quadgramRuns = runsFor({
    ...options,
    scorer: "quadgram",
    texts: TEXTS,
  });
  const lines = [
    `quadgram: ${cellCount(quadgramRuns)} cells, ${quadgramRuns.length} runs (${TEXTS} texts a cell)`,
  ];
  let cells = cellCount(quadgramRuns);
  let runs = quadgramRuns.length;
  if (options.budget !== undefined) {
    const digramRuns = runsFor({ ...options, scorer: "digram", texts: TEXTS });
    lines.push(
      `digram at budget ${options.budget}: ${cellCount(digramRuns)} cells, ${digramRuns.length} runs`,
    );
    cells += cellCount(digramRuns);
    runs += digramRuns.length;
  } else {
    lines.push(
      "digram: measured at the chosen budget only (pass --budget W to count it)",
    );
  }
  lines.push(`total: ${cells} cells, ${runs} runs`);
  process.stdout.write(`${lines.join("\n")}\n`);
  return 0;
}

function cellCount(runs) {
  return new Set(runs.map((run) => `${run.scorer}|${run.budget}|${run.length}`))
    .size;
}

// The one-shot measurement of one part. Runs already in any part file are skipped.
async function measureMode(options, text, sha256) {
  const letters = corpusLetters(text);
  const runs = runsFor(options);
  const owner = ownersOf(runs, options.of);
  // With --fresh every run of this part is measured again. The newer record of a text wins when the cells are read.
  const done = options.fresh
    ? new Set()
    : new Set(
        readRecords(options.outDir)
          .filter((record) => record.scorer === options.scorer)
          .map((record) => record.key),
      );
  const file = join(
    options.outDir,
    partFileName(options.scorer, options.part, options.of),
  );
  mkdirSync(options.outDir, { recursive: true });
  const engines = await loadEngines();
  const quadgramBinary = new Uint8Array(readFileSync(Q8_PATH));
  const quadgramMeta = JSON.parse(readFileSync(META_PATH, "utf8"));
  const context = {
    engines,
    letters,
    seed: options.seed,
    corpusSha256: sha256,
    date: options.date,
    quadgramScore: engines.quadgrams.loadQuadgrams(
      quadgramBinary,
      quadgramMeta,
    ),
    digramScore: digramScorerOf(engines),
  };
  let count = 0;
  for (const run of runs) {
    if (owner.get(run.key) !== options.part) continue;
    if (done.has(run.key)) continue;
    const record = measureRun(run, context);
    appendFileSync(file, `${JSON.stringify(record)}\n`, "utf8");
    count += 1;
    process.stdout.write(
      `${run.scorer} budget ${run.budget}, ${run.length} letters, text ${run.text}: ${record.success ? "recovered" : "missed"}, ${record.ms} ms, ${record.iterations} iterations\n`,
    );
  }
  process.stdout.write(
    `part ${options.part} of ${options.of} (${options.scorer}): ${count} runs written to ${file}\n`,
  );
  return 0;
}

// Groups the records into cells, checking that all records come from one corpus, seed and date.
function cellsFrom(records) {
  if (records.length === 0)
    throw new Error("no part files were found in the output folder");
  const { corpusSha256, seedRun, date } = records[0];
  const cells = new Map();
  for (const record of records) {
    if (record.corpusSha256 !== corpusSha256) {
      throw new Error(
        "a record was measured from a different corpus (sha256 differs)",
      );
    }
    if (record.seedRun !== seedRun || record.date !== date) {
      throw new Error(
        "the records were measured with different seeds or dates",
      );
    }
    const cellKey = `${record.scorer}|${record.budget}|${record.length}`;
    if (!cells.has(cellKey)) cells.set(cellKey, new Map());
    const texts = cells.get(cellKey);
    const previous = texts.get(record.text);
    // A text can be recorded twice when it was measured again with --fresh. The later record wins.
    if (previous === undefined || (record.at ?? "") >= (previous.at ?? "")) {
      texts.set(record.text, record);
    }
  }
  return cells;
}

function cellRow(cellKey, texts) {
  const [scorer, budget, length] = cellKey.split("|");
  const successes = [...texts.values()].filter(
    (record) => record.success,
  ).length;
  return {
    scorer,
    budget: Number(budget),
    letters: Number(length),
    texts: texts.size,
    successes,
    rate: successes / texts.size,
  };
}

// The quadgram bands at each length for one budget, read from the cells in the folder.
function bandsAt(cells, budget, bandFor) {
  const bands = new Map();
  for (const length of LENGTHS) {
    const texts = cells.get(runKey3("quadgram", budget, length));
    if (texts === undefined || texts.size < TEXTS) continue;
    bands.set(
      length,
      bandFor(cellRow(runKey3("quadgram", budget, length), texts).rate),
    );
  }
  return bands;
}

function runKey3(scorer, budget, length) {
  return `${scorer}|${budget}|${length}`;
}

// The column rule: 100 letters Often fails, and 200, 300, 400, 600 and 1000 letters Usually works.
function matchesColumn(bands) {
  if (bands.size !== LENGTHS.length) return false;
  return (
    COLUMN_RULE_LENGTHS.often.every(
      (length) => bands.get(length) === "often-fails",
    ) &&
    COLUMN_RULE_LENGTHS.usually.every(
      (length) => bands.get(length) === "usually-works",
    )
  );
}

// The smallest budget whose quadgram bands match the column rule, or undefined when none does.
function chosenFrom(cells, bandFor) {
  for (const budget of BUDGETS) {
    if (matchesColumn(bandsAt(cells, budget, bandFor))) return budget;
  }
  return undefined;
}

function selectMode(options, bandFor) {
  const cells = cellsFrom(readRecords(options.outDir));
  const lines = [
    "budget | letters | scorer | successes of texts | rate | band",
  ];
  for (const budget of BUDGETS) {
    for (const length of LENGTHS) {
      const texts = cells.get(runKey3("quadgram", budget, length));
      if (texts === undefined) {
        lines.push(`${budget} | ${length} | quadgram | not measured`);
        continue;
      }
      const row = cellRow(runKey3("quadgram", budget, length), texts);
      lines.push(
        `${budget} | ${length} | quadgram | ${row.successes} of ${row.texts} | ${row.rate} | ${bandFor(row.rate)}`,
      );
    }
  }
  for (const [cellKey, texts] of cells) {
    if (!cellKey.startsWith("digram|")) continue;
    const row = cellRow(cellKey, texts);
    lines.push(
      `${row.budget} | ${row.letters} | digram | ${row.successes} of ${row.texts} | ${row.rate} | ${bandFor(row.rate)} (text only)`,
    );
  }
  for (const budget of BUDGETS) {
    const bands = bandsAt(cells, budget, bandFor);
    const matched = matchesColumn(bands);
    lines.push(
      `budget ${budget}: ${columnMatches(cells, budget, bandFor)} of ${LENGTHS.length} lengths match the 15 second column${matched ? " (rule met)" : ""}`,
    );
  }
  const chosen = chosenFrom(cells, bandFor);
  lines.push(
    chosen === undefined
      ? "no candidate matches the 15 second column"
      : `smallest matching budget: ${chosen}`,
  );
  process.stdout.write(`${lines.join("\n")}\n`);
  return 0;
}

// The number of lengths whose quadgram band at this budget matches the column band for that length.
function columnMatches(cells, budget, bandFor) {
  const bands = bandsAt(cells, budget, bandFor);
  return LENGTHS.filter((length) => bands.get(length) === columnBand(length))
    .length;
}

function columnBand(length) {
  return COLUMN_RULE_LENGTHS.often.includes(length)
    ? "often-fails"
    : "usually-works";
}

function readExistingResult(path) {
  if (!existsSync(path)) {
    throw new Error(
      "--length rewrites one length of the committed file, which does not exist yet: run the full assemble first",
    );
  }
  return JSON.parse(readFileSync(path, "utf8"));
}

// Writes the committed file. Without --length it writes every cell. With --length (and optionally --budget) it
// rewrites only the rows of that length, keeping the other rows and the chosen budget already in the file.
function assembleMode(options, bandFor, sha256, corpusLetterCount) {
  const cells = cellsFrom(readRecords(options.outDir));
  const existing =
    options.length === undefined ? undefined : readExistingResult(options.out);
  let chosen;
  let chosenBy;
  if (existing !== undefined) {
    chosen = existing.chosenBudget;
    chosenBy = existing.chosenBy;
  } else {
    const rule = chosenFrom(cells, bandFor);
    if (options.override) {
      chosen = options.chosen;
      chosenBy = `override: no candidate matches the 15 second column; ${chosen} is the closest candidate, with ${columnMatches(cells, chosen, bandFor)} of ${LENGTHS.length} lengths matching`;
    } else {
      if (rule !== options.chosen) {
        throw new Error(
          `--chosen ${options.chosen} is not the smallest matching budget (${rule === undefined ? "none" : rule}); run --select first, or pass --override for a closest candidate`,
        );
      }
      chosen = options.chosen;
      chosenBy =
        "column rule: the smallest candidate whose quadgram bands match the 15 second column";
    }
  }
  const expected = [];
  for (const budget of BUDGETS) {
    for (const length of LENGTHS)
      expected.push(runKey3("quadgram", budget, length));
  }
  for (const length of LENGTHS)
    expected.push(runKey3("digram", chosen, length));
  const wanted = expected.filter((cellKey) => {
    const [, budget, length] = cellKey.split("|");
    if (options.length !== undefined && Number(length) !== options.length)
      return false;
    if (
      options.budget !== undefined &&
      cellKey.startsWith("quadgram") &&
      Number(budget) !== options.budget
    )
      return false;
    return true;
  });
  const rows = [];
  for (const cellKey of wanted) {
    const texts = cells.get(cellKey);
    if (texts === undefined || texts.size !== TEXTS) {
      throw new Error(
        `cell ${cellKey} is incomplete: ${texts === undefined ? 0 : texts.size} of ${TEXTS} texts`,
      );
    }
    rows.push(cellRow(cellKey, texts));
  }
  for (const cellKey of cells.keys()) {
    if (!expected.includes(cellKey)) {
      throw new Error(`unexpected cell ${cellKey} in the output folder`);
    }
  }
  const replaced = new Set(
    rows.map((row) => `${row.scorer}|${row.budget}|${row.letters}`),
  );
  const kept =
    existing === undefined
      ? []
      : existing.rows.filter(
          (row) => !replaced.has(`${row.scorer}|${row.budget}|${row.letters}`),
        );
  const sorted = [...kept, ...rows].sort(
    (a, b) =>
      a.scorer.localeCompare(b.scorer) ||
      a.budget - b.budget ||
      a.letters - b.letters,
  );
  const { corpusSha256, seedRun, date } = [...cells.values()][0]
    .values()
    .next().value;
  writeResult(options.out, {
    source: { ...SOURCE, corpusSha256, corpusLetters: corpusLetterCount },
    asOf: date,
    seed: seedRun,
    chosenBudget: chosen,
    chosenBy,
    candidates: BUDGETS,
    measure: {
      ranking:
        "anneal from app/engine/playfair-search.ts: simulated annealing over the 5 by 5 square, scored on the decrypt, with T0 = letters / 15, T1 = letters / 150 and the moves of that file. Iterations = ceil(budget / letters), so a budget is a fixed count of letter-iterations, which sets the time",
      success:
        "the best square decrypts the ciphertext to exactly the prepared plaintext (playfairPrepare, cut to the text length). Two squares that decrypt the same text both count",
      sampling:
        "text t of length L is the first L letters of the preparation of a corpus window, with the window, a random square used as the keyword, and the search seed drawn from a generator seeded from the run seed, L and t (research trial m1). The same texts are used at every budget",
      scorers: {
        quadgram:
          "the quadgram table app/analysis/data/english-quadgrams.q8, read with loadQuadgrams, measured at all candidate budgets",
        digram:
          "the sum of log probabilities of adjacent plain letters (logProbability in app/analysis/bigram.ts), measured at the chosen budget only, text only",
      },
      columnRule:
        "smallest candidate whose quadgram bands match the 15 second column: 100 letters below 0.5 (Often fails), and 200, 300, 400, 600 and 1000 letters at least 0.9 (Usually works)",
      chosenBy:
        "the planner reads the --select table and records the smallest matching budget. The budget is a fixed letter-iteration count (decision 1, Open Item 3)",
      script: "scripts/measure-playfair.mjs",
    },
    rows: sorted,
  });
  process.stdout.write(
    `wrote ${rows.length} rows (${sorted.length} in the file) with chosen budget ${chosen} to the committed file\n`,
  );
  return 0;
}

async function main() {
  const argv = process.argv.slice(2);
  const options = parseArguments(argv);
  if (options.mode === "select") {
    const engines = await loadEngines();
    return selectMode(options, engines.reliability.bandFor);
  }
  if (options.mode === "dry-cells") {
    checkCorpus(corpusPathOf(argv));
    return dryCellsMode(options);
  }
  const { text, sha256 } = checkCorpus(corpusPathOf(argv));
  if (options.mode === "assemble") {
    const engines = await loadEngines();
    return assembleMode(
      options,
      engines.reliability.bandFor,
      sha256,
      corpusLetters(text).length,
    );
  }
  return measureMode(options, text, sha256);
}

void runMain(main);
