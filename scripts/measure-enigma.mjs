#!/usr/bin/env node
// Measures how often the staged Enigma search (app/algorithms/enigma/attacks/stageSearch.ts, which runs
// app/engine/enigma-search.ts) finds the true settings, and writes the check values the Enigma page reads
// from the product engine. Nothing is copied; every machine, search and scoring call is the page's own.
//
// Usage, run one or more workers (each takes one trial at a time until none is left):
//   node scripts/measure-enigma.mjs --work --corpus PATH --date YYYY-MM-DD --seed N
// Usage, combine the trial files into the committed rates:
//   node scripts/measure-enigma.mjs --assemble --corpus PATH --date YYYY-MM-DD --seed N
// Usage, write the engine check values (app/algorithms/enigma/facts.json):
//   node scripts/measure-enigma.mjs --facts --corpus PATH
// Usage, print the cells and their trial counts without running anything:
//   node scripts/measure-enigma.mjs --dry-cells --corpus PATH
//
// --corpus may be replaced by CORPUS_FILE. The corpus is the local text of Pride and Prejudice (Project
// Gutenberg eBook 1342). Its path is an input only and is never written; only its sha256 is recorded, and
// the run refuses any file whose sha256 is not the expected one.
//
// Success. The best result of the staged search has the true rotor order, window and plugboard pairs. Rings
// are assumed AAA by the search, so with random rings the rings are not part of the check.
//
// Cells (11, 230 trials in all):
//   four-pairs    4 true pairs at 100, 200, 300 and 500 letters, 20 texts each.
//   more-pairs    6, 8 and 10 true pairs at 300 and 500 letters, 20 texts each. The search caps at 4 pairs,
//                 so these rows show the limit.
//   random-rings  4 true pairs at 300 letters with rings drawn at random, 30 texts. The search assumes rings
//                 AAA, so these rows show the failure.
//
// Work units are single trials. Each trial is claimed by creating a claim file, so any number of workers can
// run side by side and no trial is run twice. A trial whose result file exists is finished and is skipped.
// Trials are taken longest first so the workers finish together. Results and claims live in the git
// directory of this worktree (not committed); the committed output is only the rates file and the facts file.
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  renameSync,
  writeFileSync,
  openSync,
  closeSync,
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

const EXPECTED_CORPUS_SHA256 =
  "db9ada266958b1876bb95abedc2e9531813daafcb2ff9c6cf1218d1bfe856883";
const SCRIPT = "scripts/measure-enigma.mjs";
const ROWS_OUT = resolve(
  REPO_ROOT,
  "app/algorithms/enigma/attacks/reliability.json",
);
const FACTS_OUT = resolve(REPO_ROOT, "app/algorithms/enigma/facts.json");
const SOURCE = {
  title: "Pride and Prejudice",
  author: "Jane Austen",
  url: "https://www.gutenberg.org/cache/epub/1342/pg1342.txt",
  licence: "Public domain in the USA, Project Gutenberg eBook 1342",
  retrieved: "2026-12-24",
};
const ROTOR_NAMES = ["I", "II", "III", "IV", "V"];
const FACT_ORDER = ["I", "II", "III"];

// The eleven cells of the plan. Each trial of a cell draws its own span, settings and plugboard.
export const CELLS = [
  { group: "four-pairs", pairs: 4, length: 100, texts: 20, rings: "fixed" },
  { group: "four-pairs", pairs: 4, length: 200, texts: 20, rings: "fixed" },
  { group: "four-pairs", pairs: 4, length: 300, texts: 20, rings: "fixed" },
  { group: "four-pairs", pairs: 4, length: 500, texts: 20, rings: "fixed" },
  { group: "more-pairs", pairs: 6, length: 300, texts: 20, rings: "fixed" },
  { group: "more-pairs", pairs: 6, length: 500, texts: 20, rings: "fixed" },
  { group: "more-pairs", pairs: 8, length: 300, texts: 20, rings: "fixed" },
  { group: "more-pairs", pairs: 8, length: 500, texts: 20, rings: "fixed" },
  { group: "more-pairs", pairs: 10, length: 300, texts: 20, rings: "fixed" },
  { group: "more-pairs", pairs: 10, length: 500, texts: 20, rings: "fixed" },
  { group: "random-rings", pairs: 4, length: 300, texts: 30, rings: "random" },
].map((cell) => ({
  ...cell,
  id: `${cell.group}-p${cell.pairs}-l${cell.length}`,
}));

function usage(message) {
  return new Error(
    `${message}\nusage: node scripts/measure-enigma.mjs --work|--assemble --corpus PATH --date YYYY-MM-DD --seed N\n       node scripts/measure-enigma.mjs --facts --corpus PATH\n       node scripts/measure-enigma.mjs --dry-cells --corpus PATH`,
  );
}

function parseArguments(argv) {
  const options = parseOptions(argv, {
    valueNames: ["corpus", "date", "seed"],
    flagNames: ["work", "assemble", "facts", "dry-cells"],
  });
  const modes = ["work", "assemble", "facts", "dry-cells"].filter(
    (name) => options[name],
  );
  if (modes.length !== 1) {
    throw usage(
      "choose exactly one of --work, --assemble, --facts, --dry-cells",
    );
  }
  if (modes[0] === "facts" || modes[0] === "dry-cells") {
    return { mode: modes[0] };
  }
  if (options.date === undefined || !/^\d{4}-\d{2}-\d{2}$/.test(options.date)) {
    throw usage("--date must be given as YYYY-MM-DD");
  }
  if (options.seed === undefined || !/^\d+$/.test(options.seed)) {
    throw usage("--seed must be a whole number");
  }
  return {
    mode: modes[0],
    date: options.date,
    seed: Number(options.seed),
  };
}

function corpusPathOf(argv) {
  const index = argv.indexOf("--corpus");
  if (index >= 0) return argv[index + 1];
  return process.env.CORPUS_FILE;
}

// The directory of this worktree's git data, where trial files and claims are kept. Not committed.
function workDirectory() {
  const gitDir = execFileSync("git", ["rev-parse", "--git-dir"], {
    cwd: REPO_ROOT,
    encoding: "utf8",
  }).trim();
  const dir = resolve(REPO_ROOT, gitDir, "phase4-measure", "measure-enigma");
  mkdirSync(dir, { recursive: true });
  return dir;
}

// A trial's seed mixes the run seed, the cell and the trial index, so the same trial always draws the same
// span, settings and search seed, whichever worker runs it.
function trialSeed(seed, cellIndex, trialIndex) {
  let h =
    (seed >>> 0) ^
    Math.imul(cellIndex + 1, 0x27d4eb2d) ^
    Math.imul(trialIndex + 1, 0x9e3779b9);
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35) >>> 0;
  return (h ^ (h >>> 16)) >>> 0;
}

// Every trial of every cell, longest first (stage 2 grows with the text length), then by cell and index.
export function trialQueue(seed) {
  const trials = [];
  CELLS.forEach((cell, cellIndex) => {
    for (let index = 0; index < cell.texts; index++) {
      trials.push({
        id: `${cell.id}-t${String(index).padStart(2, "0")}`,
        cellIndex,
        index,
        seed: trialSeed(seed, cellIndex, index),
      });
    }
  });
  trials.sort(
    (a, b) =>
      CELLS[b.cellIndex].length - CELLS[a.cellIndex].length ||
      a.cellIndex - b.cellIndex ||
      a.index - b.index,
  );
  return trials;
}

// Draws one trial's true settings and plaintext from its own generator.
function drawTrial(letters, cell, seed) {
  const rng = mulberry32(seed);
  const span = letters.length - cell.length + 1;
  const start = Math.floor(rng() * span);
  const plain = letters.slice(start, start + cell.length);
  const rotors = [...ROTOR_NAMES];
  for (let i = 0; i < 3; i++) {
    const j = i + Math.floor(rng() * (rotors.length - i));
    [rotors[i], rotors[j]] = [rotors[j], rotors[i]];
  }
  const order = rotors.slice(0, 3);
  const window = Array.from({ length: 3 }, () =>
    String.fromCharCode(65 + Math.floor(rng() * 26)),
  ).join("");
  const rings =
    cell.rings === "random"
      ? Array.from({ length: 3 }, () =>
          String.fromCharCode(65 + Math.floor(rng() * 26)),
        ).join("")
      : "AAA";
  const alphabet = Array.from({ length: 26 }, (_, i) =>
    String.fromCharCode(65 + i),
  );
  for (let i = alphabet.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [alphabet[i], alphabet[j]] = [alphabet[j], alphabet[i]];
  }
  const plugPairs = [];
  for (let i = 0; i < cell.pairs; i++) {
    const pair = [alphabet[2 * i], alphabet[2 * i + 1]].sort().join("");
    plugPairs.push(pair);
  }
  plugPairs.sort();
  return {
    plain,
    settings: { order, window, rings, plugPairs },
  };
}

function runStagedSearch(ciphertext, seed, binary, meta, search) {
  const run = search.enigmaStagedSearchJob({
    ciphertext,
    seed,
    binary,
    meta,
  });
  let step = run.next();
  while (!step.done) step = run.next();
  return step.value;
}

// Runs one trial and returns its record. Throws if the search refuses, so a broken trial stops the run.
function runTrial(trial, cell, context) {
  const { letters, binary, meta, enigma, search } = context;
  const drawn = drawTrial(letters, cell, trial.seed);
  const { settings, plain } = drawn;
  const ciphertext = enigma.enigmaEncrypt(plain, settings);
  const started = performance.now();
  const result = runStagedSearch(ciphertext, trial.seed, binary, meta, search);
  const ms = Math.round(performance.now() - started);
  if (result.status !== "done") {
    throw new Error(`the search refused trial ${trial.id}: ${result.message}`);
  }
  const trueOrder = settings.order.join(" ");
  const truePairs = settings.plugPairs.join(" ");
  const matchOrder = result.best.order === trueOrder;
  const matchWindow = result.best.window === settings.window;
  const matchPairs = result.best.pairs === truePairs;
  return {
    kind: "enigma-trial",
    id: trial.id,
    cell: cell.id,
    group: cell.group,
    pairs: cell.pairs,
    length: cell.length,
    rings: cell.rings,
    index: trial.index,
    corpusSha256: context.sha256,
    date: context.date,
    seed: context.seed,
    success: matchOrder && matchWindow && matchPairs,
    matchOrder,
    matchWindow,
    matchPairs,
    ms,
  };
}

function trialPath(dir, id) {
  return join(dir, `${id}.json`);
}

// Atomic write: a reader never sees a half-written trial file.
function writeTrial(dir, record) {
  const target = trialPath(dir, record.id);
  const temp = `${target}.tmp-${process.pid}`;
  writeFileSync(temp, `${JSON.stringify(record, null, 2)}\n`, "utf8");
  renameSync(temp, target);
}

// Claims a trial by creating its claim file exclusively. Returns false when another worker has it.
function claim(dir, id) {
  try {
    closeSync(openSync(join(dir, `${id}.claim`), "wx"));
    return true;
  } catch (error) {
    if (error && error.code === "EEXIST") return false;
    throw error;
  }
}

async function loadContext(argv, seed, date) {
  const { text, sha256 } = checkCorpus(corpusPathOf(argv));
  if (sha256 !== EXPECTED_CORPUS_SHA256) {
    throw new Error(
      "corpus sha256 differs from the expected Pride and Prejudice text, so the run is refused",
    );
  }
  const letters = corpusLetters(text);
  const enigma = await loadEngine("app/engine/enigma.ts");
  const search = await loadEngine(
    "app/algorithms/enigma/attacks/stageSearch.ts",
  );
  const binary = new Uint8Array(
    readFileSync(resolve(REPO_ROOT, "app/analysis/data/english-quadgrams.q8")),
  );
  const meta = JSON.parse(
    readFileSync(
      resolve(REPO_ROOT, "app/analysis/data/english-quadgrams.meta.json"),
      "utf8",
    ),
  );
  return { letters, sha256, enigma, search, binary, meta, seed, date };
}

// Work mode: claim and run trials until none is left. Each finished trial is one file.
async function work(argv, args) {
  const dir = workDirectory();
  const context = await loadContext(argv, args.seed, args.date);
  const queue = trialQueue(args.seed);
  let ran = 0;
  for (const trial of queue) {
    if (existsSync(trialPath(dir, trial.id))) continue;
    if (!claim(dir, trial.id)) continue;
    const cell = CELLS[trial.cellIndex];
    const record = runTrial(trial, cell, context);
    writeTrial(dir, record);
    ran++;
    process.stdout.write(
      `${trial.id}: ${record.success ? "found" : "missed"} in ${record.ms} ms\n`,
    );
  }
  process.stdout.write(`this worker ran ${ran} trials\n`);
  return 0;
}

// Reads the finished trial files and checks that every cell holds its full texts count.
function readTrials(dir, args) {
  const trials = new Map();
  for (const name of readdirSync(dir)) {
    if (!name.endsWith(".json") || name.includes(".tmp-")) continue;
    const record = JSON.parse(readFileSync(join(dir, name), "utf8"));
    if (record.kind !== "enigma-trial") continue;
    if (record.corpusSha256 !== EXPECTED_CORPUS_SHA256) {
      throw new Error("a trial was measured from a different corpus");
    }
    if (record.seed !== args.seed || record.date !== args.date) {
      throw new Error(
        `a trial was measured with seed ${record.seed} on ${record.date}, not ${args.seed} on ${args.date}`,
      );
    }
    trials.set(record.id, record);
  }
  return trials;
}

function medianOf(values) {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1
    ? sorted[mid]
    : Math.round((sorted[mid - 1] + sorted[mid]) / 2);
}

async function assemble(argv, args) {
  const dir = workDirectory();
  const { sha256, letters } = await loadContext(argv, args.seed, args.date);
  const trials = readTrials(dir, args);
  const rows = [];
  for (const cell of CELLS) {
    const found = [];
    for (let index = 0; index < cell.texts; index++) {
      const id = `${cell.id}-t${String(index).padStart(2, "0")}`;
      const record = trials.get(id);
      if (record === undefined) {
        throw new Error(
          `cell ${cell.id} is missing trial ${index} of ${cell.texts}; finish the run before assembling`,
        );
      }
      found.push(record);
    }
    const successes = found.filter((record) => record.success).length;
    rows.push({
      id: cell.id,
      group: cell.group,
      pairs: cell.pairs,
      letters: cell.length,
      rings: cell.rings === "random" ? "random" : "AAA",
      texts: cell.texts,
      successes,
      rate: Math.round((successes / cell.texts) * 1000) / 1000,
      medianMs: medianOf(found.map((record) => record.ms)),
    });
  }
  if (rows.length !== CELLS.length) {
    throw new Error(`expected ${CELLS.length} cells, found ${rows.length}`);
  }
  const restarts = (await loadEngine("app/engine/enigma-search.ts"))
    .ENIGMA_RESTARTS;
  writeResult(ROWS_OUT, {
    source: {
      ...SOURCE,
      corpusSha256: sha256,
      corpusLetters: letters.length,
    },
    asOf: args.date,
    seed: args.seed,
    restarts,
    measure: {
      search:
        "enigmaStagedSearchJob (app/algorithms/enigma/attacks/stageSearch.ts) over app/engine/enigma-search.ts, with the quadgram table loaded by loadQuadgrams",
      success:
        "the best result has the true rotor order, window and plugboard pairs (rings are assumed AAA by the search)",
      restartRule:
        "ENIGMA_RESTARTS climbs per stage 2 candidate; the restarts apply per candidate, not per run",
      sampling:
        "each trial draws its own span of the corpus, rotor order, window, plugboard pairs and (random-rings cell only) rings from a generator seeded by the run seed, cell and trial index",
      cap: "the search caps the plugboard at 4 pairs, so the 6, 8 and 10 pair rows show the limit",
      script: SCRIPT,
    },
    rows,
  });
  process.stdout.write(`wrote ${rows.length} cells to ${ROWS_OUT}\n`);
  return 0;
}

// The five outputs of pressing A five times with the working settings, and the number of self-maps over
// every window position of the working rotor order.
async function facts() {
  const enigma = await loadEngine("app/engine/enigma.ts");
  const base = { order: FACT_ORDER, rings: "AAA", plugPairs: [] };
  let window = "AAA";
  let pressFiveA = "";
  for (let press = 0; press < 5; press++) {
    const result = enigma.enigmaPressKey({ ...base, window }, "A");
    pressFiveA += result.output;
    window = result.windowAfter;
  }
  // The first letter that repeats among the first 26 presses of A from the same start (the engine computes it).
  const outputs = [];
  window = "AAA";
  for (let press = 0; press < 26; press++) {
    const result = enigma.enigmaPressKey({ ...base, window }, "A");
    outputs.push(result.output);
    window = result.windowAfter;
  }
  let repeatOfA = null;
  for (let j = 1; j < outputs.length && repeatOfA === null; j++) {
    const i = outputs.indexOf(outputs[j]);
    if (i < j) repeatOfA = { letter: outputs[j], first: i + 1, second: j + 1 };
  }
  if (repeatOfA === null) {
    throw new Error("no repeat among the first 26 presses of A");
  }
  let selfMapCount = 0;
  let windowsChecked = 0;
  const letterOf = (n) => String.fromCharCode(65 + n);
  for (let start = 0; start < 26 * 26 * 26; start++) {
    const w = `${letterOf(Math.floor(start / 676))}${letterOf(Math.floor(start / 26) % 26)}${letterOf(start % 26)}`;
    windowsChecked++;
    for (let code = 0; code < 26; code++) {
      const letter = letterOf(code);
      const out = enigma.enigmaPressKey({ ...base, window: w }, letter).output;
      if (out === letter) selfMapCount++;
    }
  }
  if (selfMapCount !== 0) {
    throw new Error(
      `the engine has ${selfMapCount} self-maps for order I II III, so the facts are not written`,
    );
  }
  writeResult(FACTS_OUT, {
    pressFiveA,
    repeatOfA,
    selfMapCount,
    settings: {
      order: FACT_ORDER.join(" "),
      window: "AAA",
      rings: "AAA",
      plugboard: "none",
    },
    windowsChecked,
    lettersChecked: 26,
    script: SCRIPT,
  });
  process.stdout.write(
    `pressFiveA ${pressFiveA}, selfMapCount ${selfMapCount}, windows checked ${windowsChecked}\n`,
  );
  return 0;
}

function dryCells() {
  for (const cell of CELLS) {
    process.stdout.write(
      `${cell.id}: ${cell.pairs} pairs, ${cell.length} letters, ${cell.texts} texts, rings ${cell.rings}\n`,
    );
  }
  const total = trialQueue(0).length;
  process.stdout.write(`${CELLS.length} cells, ${total} trials\n`);
  return 0;
}

async function main() {
  const argv = process.argv.slice(2);
  const args = parseArguments(argv);
  if (args.mode === "dry-cells") {
    checkCorpus(corpusPathOf(argv));
    return dryCells();
  }
  if (args.mode === "facts") {
    checkCorpus(corpusPathOf(argv));
    return facts();
  }
  if (args.mode === "work") return work(argv, args);
  if (args.mode === "assemble") return assemble(argv, args);
  throw usage("unknown mode");
}

void runMain(main);
