#!/usr/bin/env node
// Measures, in headless Chromium, how long each learner-facing search takes, and writes the three timing
// files the pages read: app/algorithms/playfair/timing.json, app/algorithms/enigma/timing.json and
// app/lab/identify/timing.json. The timed code is the product's own: the Playfair job (searchJob.ts), the
// Enigma stage functions (engine/enigma-search.ts) and the identification analysis (analyseText). They run in
// a static harness page built from scripts/browser-harness with the repository's Vite. The harness loads
// product modules only, and the static server accepts requests from 127.0.0.1 only.
//
// Usage, check the plan and the counts without a browser:
//   node scripts/measure-browser.mjs --dry-run
// Usage, prove the driver end to end with tiny counts. Writes to a scratch folder, never to the timing files:
//   node scripts/measure-browser.mjs --smoke [--scratch DIR]
// Usage, the real run. Run it alone, with the machine quiet, in the background:
//   node scripts/measure-browser.mjs --date YYYY-MM-DD [--only playfair|enigma|identify] [--log PATH] [--fresh] [--parts DIR]
// Usage, lower the Playfair budget one step when a cell is over 20 seconds (an explicit command, not part of
// the run; the run only reports the cells over 15 and 20 seconds). Then run the real Playfair part again:
//   node scripts/measure-browser.mjs --lower-playfair --date YYYY-MM-DD [--log PATH]
//
// Environment. CORPUS_FILE is the local path of the Pride and Prejudice text (never written to a file; only its
// sha256 is recorded). CHROME_EXE is an optional Chromium executable. Without it Playwright's own build is used.
//
// Resume. Each finished browser run is appended as one JSON line to a part file in --parts, so a stopped run
// goes on where it stopped. --fresh discards those lines for the parts being run.
import { execFileSync } from "node:child_process";
import {
  appendFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { createServer } from "node:http";
import { cpus } from "node:os";
import { dirname, extname, join, relative, resolve, sep } from "node:path";
import { chromium } from "playwright";
import {
  checkCorpus,
  corpusLetters,
  loadEngine,
  parseOptions,
  REPO_ROOT,
  runMain,
} from "./measure-common.mjs";

const BUDGET_FILE = resolve(
  REPO_ROOT,
  "app/algorithms/playfair/attacks/budget.ts",
);
const ENIGMA_SEARCH_FILE = resolve(REPO_ROOT, "app/engine/enigma-search.ts");
const PLAYFAIR_TIMING = resolve(
  REPO_ROOT,
  "app/algorithms/playfair/timing.json",
);
const ENIGMA_TIMING = resolve(REPO_ROOT, "app/algorithms/enigma/timing.json");
const IDENTIFY_TIMING = resolve(REPO_ROOT, "app/lab/identify/timing.json");
const QUADGRAM_BINARY = resolve(
  REPO_ROOT,
  "app/analysis/data/english-quadgrams.q8",
);
const QUADGRAM_META = resolve(
  REPO_ROOT,
  "app/analysis/data/english-quadgrams.meta.json",
);
const MEASURE_PLAYFAIR = resolve(REPO_ROOT, "scripts/measure-playfair.mjs");
const HARNESS_CONFIG = resolve(
  REPO_ROOT,
  "scripts/browser-harness/vite.config.mjs",
);
const HARNESS_DIST = resolve(REPO_ROOT, "node_modules/.cache/browser-harness");
const DEFAULT_PARTS = resolve(
  REPO_ROOT,
  "node_modules/.cache/measure-browser/parts",
);
const DEFAULT_SCRATCH = resolve(
  REPO_ROOT,
  "node_modules/.cache/measure-browser/smoke",
);

// The Playfair grid measured by plan 04-19 (the budget can only be lowered along it).
const PLAYFAIR_GRID = [
  500000000, 1000000000, 1500000000, 2000000000, 3000000000,
];
const PLAYFAIR_LENGTHS = [100, 200, 300, 400, 600, 1000];
// The page's scorer names (timing.json keys) and the job's scorer names.
const PLAYFAIR_SCORERS = [
  { key: "quadgram", job: "quadgram" },
  { key: "letterPairs", job: "digram" },
];
const PLAYFAIR_TRIALS = 3;
const PLAYFAIR_TARGET_MS = 15000;
const PLAYFAIR_HARD_MS = 20000;
const PLAYFAIR_KEYWORD = "BRIGHTEN";
const SEED = 2026;
const ENIGMA_LETTERS = 300;
const ENIGMA_TRIALS = 3;
const ENIGMA_SETTINGS = {
  order: ["I", "II", "III"],
  window: "AAA",
  rings: "AAA",
  plugPairs: [],
};
const IDENTIFY_LETTERS = 4000;
const IDENTIFY_TRIALS = 5;
const IDENTIFY_TARGET_MS = 100;
const PARTS = ["playfair", "enigma", "identify"];
// The counts the dry run must report. They are the plan's: 36 Playfair runs, 3 plus 3 Enigma runs, 5 identify runs.
const EXPECTED = {
  playfair: 36,
  enigmaStage1: 3,
  enigmaStage2: 3,
  identify: 5,
};
// Tiny counts for --smoke only. The smoke output goes to the scratch folder.
const SMOKE = {
  playfairBudget: 2000000,
  trials: 1,
  enigmaRestarts: 2,
  enigmaKeep: 3,
};
const CONTENT_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".map": "application/json; charset=utf-8",
};

function usage(message) {
  return new Error(
    `${message}\nusage: node scripts/measure-browser.mjs --dry-run | --smoke [--scratch DIR] | --date YYYY-MM-DD [--only playfair|enigma|identify] [--log PATH] [--fresh] [--parts DIR] | --lower-playfair --date YYYY-MM-DD [--log PATH]`,
  );
}

let logPath = null;

// Writes one progress line to stdout, and to the log file when --log is given.
function log(message) {
  const line = `${new Date().toISOString()} ${message}`;
  process.stdout.write(`${line}\n`);
  if (logPath !== null) {
    mkdirSync(dirname(logPath), { recursive: true });
    appendFileSync(logPath, `${line}\n`, "utf8");
  }
}

function relativeToRepo(path) {
  return relative(REPO_ROOT, path).split(sep).join("/");
}

function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

function validDate(value) {
  return typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value);
}

// The Playfair budget as committed in budget.ts. The driver reads the file text, so a lowered value is seen
// at once without reloading any module.
function readBudget() {
  const match = /PLAYFAIR_LETTER_ITERATION_BUDGET = (\d+);/.exec(
    readFileSync(BUDGET_FILE, "utf8"),
  );
  if (match === null) {
    throw new Error("budget.ts has no PLAYFAIR_LETTER_ITERATION_BUDGET value");
  }
  return Number(match[1]);
}

// The Enigma constants of the staged search, read from its source text for the plan and the checks.
function readEnigmaConstants() {
  const text = readFileSync(ENIGMA_SEARCH_FILE, "utf8");
  const value = (name) => {
    const match = new RegExp(`export const ${name} = (\\d+);`).exec(text);
    if (match === null) throw new Error(`enigma-search.ts has no ${name}`);
    return Number(match[1]);
  };
  return {
    keep: value("ENIGMA_STAGE_ONE_KEEP"),
    restarts: value("ENIGMA_RESTARTS"),
    cap: value("ENIGMA_PLUG_CAP"),
  };
}

function median(values) {
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1
    ? sorted[middle]
    : (sorted[middle - 1] + sorted[middle]) / 2;
}

function roundMs(value) {
  return Math.round(value);
}

function roundTenth(value) {
  return Math.round(value * 10) / 10;
}

function readJsonIfExists(path) {
  return existsSync(path) ? JSON.parse(readFileSync(path, "utf8")) : null;
}

function writeJson(path, value) {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, `${JSON.stringify(value, null, 2)}\n`, "utf8");
}

// The plan of each part. The dry run and the real run both use these lists, so the counts they report are the
// runs they make.
function planPlayfair() {
  const runs = [];
  for (const length of PLAYFAIR_LENGTHS) {
    for (const scorer of PLAYFAIR_SCORERS) {
      for (let trial = 1; trial <= PLAYFAIR_TRIALS; trial++) {
        runs.push({ length, scorer, trial });
      }
    }
  }
  return runs;
}

function planEnigma() {
  const stage1 = [];
  const stage2 = [];
  for (let trial = 1; trial <= ENIGMA_TRIALS; trial++) {
    stage1.push({ trial });
    stage2.push({ trial });
  }
  return { stage1, stage2 };
}

function planIdentify() {
  return { warmUps: 1, runs: IDENTIFY_TRIALS };
}

function outputsFor(scratch) {
  if (scratch === null) {
    return {
      playfair: PLAYFAIR_TIMING,
      enigma: ENIGMA_TIMING,
      identify: IDENTIFY_TIMING,
    };
  }
  return {
    playfair: join(scratch, "playfair/timing.json"),
    enigma: join(scratch, "enigma/timing.json"),
    identify: join(scratch, "identify/timing.json"),
  };
}

// Builds the harness page with the repository's Vite and the current budget.ts. The Playfair cells are only
// meaningful for the budget the build was made from, so every Playfair part builds again.
async function buildHarness() {
  const { build } = await import("vite");
  await build({ configFile: HARNESS_CONFIG, logLevel: "warn" });
}

// A static server for the built harness on 127.0.0.1, on a free port. It serves files under the build folder
// only, and it is closed by closeHarness.
function startStaticServer(root) {
  const server = createServer((req, res) => {
    const pathname = decodeURIComponent(
      new URL(req.url ?? "/", "http://127.0.0.1").pathname,
    );
    const relativePath = pathname === "/" ? "index.html" : pathname.slice(1);
    const file = resolve(root, relativePath);
    const inside = file === root || file.startsWith(`${root}${sep}`);
    if (!inside || !existsSync(file) || !statSync(file).isFile()) {
      res.writeHead(404, { "content-type": "text/plain; charset=utf-8" });
      res.end("Not found");
      return;
    }
    res.writeHead(200, {
      "content-type":
        CONTENT_TYPES[extname(file)] ?? "application/octet-stream",
      "cache-control": "no-store",
    });
    res.end(readFileSync(file));
  });
  return new Promise((resolvePromise, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", () => resolvePromise(server));
  });
}

async function openHarness() {
  await buildHarness();
  const server = await startStaticServer(HARNESS_DIST);
  const { port } = server.address();
  const origin = `http://127.0.0.1:${port}/`;
  let browser = null;
  try {
    browser = await chromium.launch({
      headless: true,
      ...(process.env.CHROME_EXE
        ? { executablePath: process.env.CHROME_EXE }
        : {}),
    });
    const context = await browser.newContext();
    // The harness makes no request beyond its own files. Anything else is refused.
    await context.route("**/*", (route) =>
      route.request().url().startsWith(origin)
        ? route.continue()
        : route.abort(),
    );
    const page = await context.newPage();
    page.on("pageerror", (error) => log(`page error: ${error.message}`));
    await page.goto(origin);
    await page.waitForFunction(() => window.__ready === true, undefined, {
      timeout: 60000,
    });
    return { server, browser, page, version: browser.version() };
  } catch (error) {
    if (browser !== null) await browser.close();
    await new Promise((resolvePromise) => server.close(resolvePromise));
    throw error;
  }
}

async function closeHarness(session) {
  await session.browser.close();
  await new Promise((resolvePromise) => session.server.close(resolvePromise));
}

async function runJob(session, job) {
  const result = await session.page.evaluate(
    (payload) => window.runJob(payload),
    job,
  );
  return result.reply;
}

// The Playfair ciphertexts: for each length, the first L letters of the playfair preparation of the corpus,
// encrypted with the keyword. Each has exactly L letters, so the search runs on the stated length.
async function playfairCiphertexts(letters) {
  const playfair = await loadEngine("app/engine/playfair.ts");
  const out = new Map();
  for (const length of PLAYFAIR_LENGTHS) {
    const prepared = playfair
      .playfairPrepare(letters.slice(0, 2 * length))
      .join("")
      .slice(0, length);
    const cipher = playfair
      .playfairEncrypt(prepared, PLAYFAIR_KEYWORD)
      .replace(/[^A-Za-z]/g, "")
      .toUpperCase();
    if (prepared.length !== length || cipher.length !== length) {
      throw new Error(
        `the playfair text at ${length} letters came out with ${cipher.length} letters`,
      );
    }
    out.set(length, cipher);
  }
  return out;
}

// The Enigma ciphertext: the first 300 corpus letters, enciphered by the product's machine with a fixed setting.
async function enigmaCiphertext(letters) {
  const enigma = await loadEngine("app/engine/enigma.ts");
  const cipher = enigma.enigmaLetters(
    enigma.enigmaEncrypt(letters.slice(0, ENIGMA_LETTERS), ENIGMA_SETTINGS),
  );
  if (cipher.length !== ENIGMA_LETTERS) {
    throw new Error(
      `the enigma text came out with ${cipher.length} letters, not ${ENIGMA_LETTERS}`,
    );
  }
  return cipher;
}

function partsPath(ctx, name) {
  return join(ctx.partsDir, `${name}.jsonl`);
}

// Reads the finished runs of one part, keyed as the run was asked for.
function loadParts(ctx, name) {
  const found = new Map();
  const path = partsPath(ctx, name);
  if (!existsSync(path)) return found;
  for (const line of readFileSync(path, "utf8").split("\n")) {
    if (line.trim() === "") continue;
    const record = JSON.parse(line);
    found.set(record.key, record.value);
  }
  return found;
}

function savePart(ctx, name, key, value) {
  mkdirSync(ctx.partsDir, { recursive: true });
  appendFileSync(partsPath(ctx, name), `${JSON.stringify({ key, value })}\n`);
  ctx.parts.get(name).set(key, value);
}

// One Playfair cell: the median and the maximum of its trials, the table load (quadgram only), and the flags
// the tests read. A cell over 15 seconds is flagged aboveTarget.
function playfairCell(runs, scorer) {
  const ms = runs.map((run) => run.ms);
  const maxMs = roundMs(Math.max(...ms));
  const cell = {
    medianMs: roundMs(median(ms)),
    maxMs,
    trials: runs.length,
    iterations: runs[0].iterations,
  };
  if (scorer.key === "quadgram") {
    cell.loadMs = roundMs(median(runs.map((run) => run.loadMs)));
  }
  if (maxMs > PLAYFAIR_TARGET_MS) cell.aboveTarget = true;
  return cell;
}

// The cells over the target and over the hard limit, for the report and the lowering command.
function overCells(lengths) {
  const over15 = [];
  const over20 = [];
  for (const [length, scorers] of Object.entries(lengths)) {
    for (const scorer of PLAYFAIR_SCORERS) {
      const cell = scorers[scorer.key];
      if (cell === undefined || cell.maxMs === null) continue;
      if (cell.maxMs > PLAYFAIR_HARD_MS) {
        over20.push({
          length: Number(length),
          scorer: scorer.key,
          maxMs: cell.maxMs,
        });
      } else if (cell.maxMs > PLAYFAIR_TARGET_MS) {
        over15.push({
          length: Number(length),
          scorer: scorer.key,
          maxMs: cell.maxMs,
        });
      }
    }
  }
  return { over15, over20 };
}

async function runPlayfairPart(ctx, session) {
  const smoke = ctx.smoke;
  const budget = smoke ? SMOKE.playfairBudget : ctx.budget;
  const trialsPerCell = smoke ? SMOKE.trials : PLAYFAIR_TRIALS;
  const runsByCell = new Map();
  for (const run of planPlayfair()) {
    if (smoke && run.trial > trialsPerCell) continue;
    const key = [
      "pf",
      ctx.corpusSha.slice(0, 16),
      budget,
      run.scorer.key,
      run.length,
      run.trial,
    ].join("|");
    let reply = ctx.parts.get("playfair").get(key);
    if (reply === undefined) {
      const job = {
        kind: "playfair",
        ciphertext: ctx.playfairCipher.get(run.length),
        scorer: run.scorer.job,
        seed: SEED,
      };
      // The full run passes no budget: the page's job reads budget.ts, which the harness was built from.
      if (smoke) job.budget = budget;
      reply = await runJob(session, job);
      if (reply.iterations !== Math.ceil(budget / run.length)) {
        throw new Error(
          `the job ran ${reply.iterations} iterations at ${run.length} letters, expected ${Math.ceil(budget / run.length)}`,
        );
      }
      savePart(ctx, "playfair", key, reply);
      log(
        `playfair ${run.scorer.key} ${run.length} letters, trial ${run.trial}: ${roundMs(reply.ms)} ms`,
      );
    }
    const cellKey = `${run.length}|${run.scorer.key}`;
    if (!runsByCell.has(cellKey)) runsByCell.set(cellKey, []);
    runsByCell.get(cellKey).push(reply);
  }
  const lengths = {};
  for (const length of PLAYFAIR_LENGTHS) {
    lengths[String(length)] = {};
    for (const scorer of PLAYFAIR_SCORERS) {
      const runs = runsByCell.get(`${length}|${scorer.key}`) ?? [];
      lengths[String(length)][scorer.key] = playfairCell(runs, scorer);
    }
  }
  const lowered = smoke ? [] : ctx.lowered;
  const file = {
    ...(smoke ? { smoke: true } : {}),
    asOf: ctx.date,
    browser: `Chromium ${session.version}`,
    cores: cpus().length,
    node: process.version,
    trials: trialsPerCell,
    budget,
    targetMs: PLAYFAIR_TARGET_MS,
    hardMs: PLAYFAIR_HARD_MS,
    lowered,
    lengths,
  };
  writeJson(ctx.outputs.playfair, file);
  const { over15, over20 } = overCells(lengths);
  log(`playfair written: budget ${budget}`);
  for (const cell of over15) {
    log(
      `over 15 s: ${cell.scorer} at ${cell.length} letters, max ${cell.maxMs} ms`,
    );
  }
  for (const cell of over20) {
    log(
      `over 20 s: ${cell.scorer} at ${cell.length} letters, max ${cell.maxMs} ms`,
    );
  }
  if (over20.length > 0 && !smoke) {
    log(
      "some cells are over 20 s. Run --lower-playfair to lower the budget one step, then run --only playfair again.",
    );
  }
}

async function runEnigmaPart(ctx, session) {
  const smoke = ctx.smoke;
  const plan = planEnigma();
  const constants = readEnigmaConstants();
  const restarts = smoke ? SMOKE.enigmaRestarts : constants.restarts;
  const keep = smoke ? SMOKE.enigmaKeep : constants.keep;
  const trials = smoke ? 1 : ENIGMA_TRIALS;
  const stage1 = [];
  const stage2 = [];
  for (const run of plan.stage1.slice(0, trials)) {
    const key = [
      "e1",
      ctx.corpusSha.slice(0, 16),
      ENIGMA_LETTERS,
      run.trial,
    ].join("|");
    let reply = ctx.parts.get("enigma").get(key);
    if (reply === undefined) {
      reply = await runJob(session, {
        kind: "enigma-stage1",
        ciphertext: ctx.enigmaText,
      });
      savePart(ctx, "enigma", key, reply);
      log(
        `enigma stage 1, trial ${run.trial}: build ${roundMs(reply.buildMs)} ms, search ${roundMs(reply.searchMs)} ms`,
      );
    }
    stage1.push(reply);
  }
  for (const run of plan.stage2.slice(0, trials)) {
    const key = [
      "e2",
      ctx.corpusSha.slice(0, 16),
      ENIGMA_LETTERS,
      restarts,
      keep,
      run.trial,
    ].join("|");
    let reply = ctx.parts.get("enigma").get(key);
    if (reply === undefined) {
      const job = {
        kind: "enigma-stage2",
        ciphertext: ctx.enigmaText,
        seed: SEED,
        keep,
        restarts,
      };
      reply = await runJob(session, job);
      savePart(ctx, "enigma", key, reply);
      log(`enigma stage 2, trial ${run.trial}: ${roundMs(reply.ms)} ms`);
    }
    stage2.push(reply);
  }
  if (!smoke) {
    if (
      stage1.length !== EXPECTED.enigmaStage1 ||
      stage2.length !== EXPECTED.enigmaStage2
    ) {
      throw new Error("the Enigma run count does not match the plan");
    }
    if (
      stage2.some(
        (reply) =>
          reply.candidates !== constants.keep ||
          reply.restarts !== constants.restarts,
      )
    ) {
      throw new Error(
        "stage 2 did not climb the planned candidates and restarts",
      );
    }
  }
  const stage2Ms = stage2.map((reply) => reply.ms);
  const file = {
    ...(smoke ? { smoke: true } : {}),
    asOf: ctx.date,
    letters: ENIGMA_LETTERS,
    method:
      "One browser page with one worker running the staged search engine at 300 letters. Stage 1 is the sixty output tables (build) and the scoring of the 17,576 starts of each order (search), then the top candidates are selected (top). Stage 2 is the plugboard climb of the top candidates with their restarts and at most 4 pairs, timed alone. Each figure is the median of the runs, in milliseconds.",
    browser: `Chromium ${session.version}`,
    cores: cpus().length,
    node: process.version,
    stage1: {
      buildMs: roundMs(median(stage1.map((reply) => reply.buildMs))),
      searchMs: roundMs(median(stage1.map((reply) => reply.searchMs))),
      topMs: roundMs(median(stage1.map((reply) => reply.topMs))),
      runs: stage1.length,
    },
    stage2: {
      medianMs: roundMs(median(stage2Ms)),
      maxMs: roundMs(Math.max(...stage2Ms)),
      candidates: stage2[0].candidates,
      restarts: stage2[0].restarts,
      cap: stage2[0].cap,
      runs: stage2.length,
    },
  };
  writeJson(ctx.outputs.enigma, file);
  log(`enigma written: stage 2 median ${file.stage2.medianMs} ms`);
}

async function runIdentifyPart(ctx, session) {
  const plan = planIdentify();
  const trials = ctx.smoke ? 1 : plan.runs;
  const text = ctx.letters.slice(0, IDENTIFY_LETTERS);
  // A warm-up run is not counted.
  await session.page.evaluate((payload) => window.runIdentify(payload), text);
  const runs = [];
  for (let trial = 1; trial <= trials; trial++) {
    const run = await session.page.evaluate(
      (payload) => window.runIdentify(payload),
      text,
    );
    if (run.letters !== IDENTIFY_LETTERS) {
      throw new Error(
        `the analysis measured ${run.letters} letters, not ${IDENTIFY_LETTERS}`,
      );
    }
    runs.push(run.ms);
    log(`identify, trial ${trial}: ${roundTenth(run.ms)} ms`);
  }
  const runsMs = runs.map(roundTenth);
  const medianMs = roundTenth(median(runsMs));
  const file = {
    ...(ctx.smoke ? { smoke: true } : {}),
    asOf: ctx.date,
    browser: `Chromium ${session.version}`,
    cores: cpus().length,
    node: process.version,
    measuredBy:
      "One browser page running the identification analysis (analyseText) on the first 4,000 letters of a public-domain text, on the page thread. One warm-up run, then the timed runs.",
    letters: IDENTIFY_LETTERS,
    trials,
    runsMs,
    medianMs,
    maxMs: roundTenth(Math.max(...runsMs)),
    targetMs: IDENTIFY_TARGET_MS,
    decision: medianMs <= IDENTIFY_TARGET_MS ? "main thread" : "worker",
  };
  writeJson(ctx.outputs.identify, file);
  log(`identify written: median ${medianMs} ms, decision ${file.decision}`);
}

// The next smaller budget on the grid, or undefined when the budget is already the floor.
function lowerStep(budget) {
  const smaller = PLAYFAIR_GRID.filter((value) => value < budget);
  return smaller.length === 0 ? undefined : Math.max(...smaller);
}

// Writes the new budget into budget.ts. Only the value changes; the comment above it stays as plan 04-19 wrote it.
function writeBudget(value) {
  const text = readFileSync(BUDGET_FILE, "utf8");
  const next = text.replace(
    /PLAYFAIR_LETTER_ITERATION_BUDGET = \d+;/,
    `PLAYFAIR_LETTER_ITERATION_BUDGET = ${value};`,
  );
  if (next === text && !text.includes(`= ${value};`)) {
    throw new Error(
      "budget.ts has no PLAYFAIR_LETTER_ITERATION_BUDGET value to change",
    );
  }
  writeFileSync(BUDGET_FILE, next, "utf8");
}

// The explicit lowering step. Without a cell over 20 seconds it changes nothing. At the floor of the grid it
// records the over-limit cells with a null median. Otherwise it writes the reliability table for the lower
// budget with plan 04-19's assemble step, writes budget.ts, and records the step in the lowered list. The
// Playfair part then has to run again for all six lengths.
function lowerPlayfair(date) {
  const timing = readJsonIfExists(PLAYFAIR_TIMING);
  if (timing === null) {
    throw new Error(
      "there is no playfair timing file yet: run --only playfair first",
    );
  }
  const budget = readBudget();
  if (timing.budget !== budget) {
    throw new Error(
      `the timing file records budget ${timing.budget} but budget.ts has ${budget}: run --only playfair first`,
    );
  }
  const { over20 } = overCells(timing.lengths);
  if (over20.length === 0) {
    log(`no cell is over 20 s at budget ${budget}: nothing to lower`);
    return 0;
  }
  const lower = lowerStep(budget);
  if (lower === undefined) {
    for (const cell of over20) {
      timing.lengths[String(cell.length)][cell.scorer].medianMs = null;
      timing.lengths[String(cell.length)][cell.scorer].overLimit = true;
    }
    writeJson(PLAYFAIR_TIMING, timing);
    log(
      `budget ${budget} is the floor of the grid. Over limit, median null: ${over20
        .map((cell) => `${cell.scorer} ${cell.length}`)
        .join(", ")}`,
    );
    return 0;
  }
  execFileSync(
    process.execPath,
    [
      MEASURE_PLAYFAIR,
      "--assemble",
      "--date",
      date,
      "--seed",
      String(SEED),
      "--chosen",
      String(lower),
      "--override",
    ],
    {
      cwd: REPO_ROOT,
      env: process.env,
      stdio: ["ignore", "inherit", "inherit"],
    },
  );
  writeBudget(lower);
  const worst = over20.reduce((a, b) => (b.maxMs > a.maxMs ? b : a));
  timing.lowered = [
    ...(timing.lowered ?? []),
    {
      from: budget,
      to: lower,
      reason: `${worst.scorer} at ${worst.length} letters had max ${worst.maxMs} ms, over 20 s`,
    },
  ];
  timing.budget = lower;
  writeJson(PLAYFAIR_TIMING, timing);
  log(
    `budget lowered from ${budget} to ${lower}. Run --only playfair to time all six lengths again.`,
  );
  return 0;
}

function dryRun() {
  const budget = readBudget();
  const constants = readEnigmaConstants();
  const playfairRuns = planPlayfair().length;
  const enigma = planEnigma();
  const identify = planIdentify();
  const plan = {
    mode: "dry-run",
    playfair: {
      budget,
      budgetSource: relativeToRepo(BUDGET_FILE),
      lengths: PLAYFAIR_LENGTHS,
      scorers: PLAYFAIR_SCORERS.map((scorer) => scorer.key),
      trialsPerCell: PLAYFAIR_TRIALS,
      runs: playfairRuns,
    },
    enigma: {
      letters: ENIGMA_LETTERS,
      stage1Runs: enigma.stage1.length,
      stage2Runs: enigma.stage2.length,
      candidates: constants.keep,
      restarts: constants.restarts,
      cap: constants.cap,
    },
    identify: {
      letters: IDENTIFY_LETTERS,
      warmUps: identify.warmUps,
      runs: identify.runs,
    },
    corpus: process.env.CORPUS_FILE ? "set" : "unset",
    chromeExe: process.env.CHROME_EXE ? "set" : "default",
    outputs: Object.values(outputsFor(null)).map(relativeToRepo),
  };
  process.stdout.write(`${JSON.stringify(plan, null, 2)}\n`);
  const ok =
    playfairRuns === EXPECTED.playfair &&
    enigma.stage1.length === EXPECTED.enigmaStage1 &&
    enigma.stage2.length === EXPECTED.enigmaStage2 &&
    identify.runs === EXPECTED.identify;
  if (!ok) {
    process.stderr.write("the plan does not have the planned run counts\n");
    return 1;
  }
  return 0;
}

// The measuring run: the corpus, the ciphertexts, the browser, then each part that was asked for.
async function measure(options) {
  const smoke = options.smoke === true;
  const date = options.date ?? (smoke ? todayIso() : undefined);
  if (!validDate(date)) throw usage("--date must be given as YYYY-MM-DD");
  const scratch = smoke ? resolve(options.scratch ?? DEFAULT_SCRATCH) : null;
  const parts = options.only === undefined ? PARTS : options.only.split(",");
  for (const part of parts) {
    if (!PARTS.includes(part)) throw usage(`--only takes ${PARTS.join(", ")}`);
  }
  const corpus = checkCorpus(process.env.CORPUS_FILE);
  const letters = corpusLetters(corpus.text);
  const partsDir = resolve(options.parts ?? DEFAULT_PARTS);
  const ctx = {
    smoke,
    date,
    scratch,
    partsDir,
    corpusSha: corpus.sha256,
    letters,
    outputs: outputsFor(scratch),
    budget: readBudget(),
    lowered: readJsonIfExists(PLAYFAIR_TIMING)?.lowered ?? [],
    parts: new Map(PARTS.map((name) => [name, new Map()])),
  };
  if (options.fresh === true) {
    for (const part of parts) {
      rmSync(partsPath(ctx, part), { force: true });
    }
  }
  for (const part of parts) {
    ctx.parts.set(part, loadParts(ctx, part));
  }
  ctx.playfairCipher = await playfairCiphertexts(letters);
  ctx.enigmaText = await enigmaCiphertext(letters);
  const binaryBase64 = readFileSync(QUADGRAM_BINARY).toString("base64");
  const metaJson = readFileSync(QUADGRAM_META, "utf8");
  log(
    `${smoke ? "smoke run" : "measuring run"}: parts ${parts.join(", ")}, budget ${ctx.budget}`,
  );
  const session = await openHarness();
  try {
    await session.page.evaluate(
      ([binary, meta]) => window.setTables(binary, meta),
      [binaryBase64, metaJson],
    );
    if (parts.includes("playfair")) await runPlayfairPart(ctx, session);
    if (parts.includes("enigma")) await runEnigmaPart(ctx, session);
    if (parts.includes("identify")) await runIdentifyPart(ctx, session);
  } finally {
    await closeHarness(session);
  }
  log(`done. Outputs: ${parts.map((part) => ctx.outputs[part]).join(", ")}`);
  return 0;
}

async function main() {
  const options = parseOptions(process.argv.slice(2), {
    valueNames: ["only", "log", "date", "parts", "scratch"],
    flagNames: ["dry-run", "smoke", "fresh", "lower-playfair"],
  });
  if (options.log !== undefined) logPath = resolve(options.log);
  const modes = ["dry-run", "smoke", "lower-playfair"].filter(
    (name) => options[name] === true,
  );
  if (modes.length > 1) {
    throw usage("choose one of --dry-run, --smoke or --lower-playfair");
  }
  if (options["dry-run"] === true) return dryRun();
  if (options["lower-playfair"] === true) {
    if (!validDate(options.date))
      throw usage("--date must be given as YYYY-MM-DD");
    checkCorpus(process.env.CORPUS_FILE);
    return lowerPlayfair(options.date);
  }
  return measure({
    smoke: options.smoke === true,
    date: options.date,
    scratch: options.scratch,
    only: options.only,
    parts: options.parts,
    fresh: options.fresh,
  });
}

void runMain(main);
