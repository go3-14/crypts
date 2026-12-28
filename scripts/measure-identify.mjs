#!/usr/bin/env node
// Identification measurements for the lab (plan 04-23). The script draws samples of the nine cipher families
// from a public-domain text, encrypts them with the product engines in app/engine, measures the nine statistics
// with the shipped code in app/lab/identify, and writes the committed data files.
//
// Work is split into cells: one family at one length, 100 samples each. A cell is written to the local results
// folder only once all its samples are measured, and an existing cell is kept unless --fresh is given.
//
// Usage, one text per process:
//   node scripts/measure-identify.mjs --set tune --date YYYY-MM-DD [--corpus PATH] [--fresh] [--dry-cells]
//   node scripts/measure-identify.mjs --set tune --date YYYY-MM-DD --assemble     writes profiles.json
//   node scripts/measure-identify.mjs --set tune --date YYYY-MM-DD --select-tie   prints the tie rule table
//   node scripts/measure-identify.mjs --set test --date YYYY-MM-DD --assemble     writes the test data files
//   node scripts/measure-identify.mjs --set test --date YYYY-MM-DD --assemble --rescore   overwrites them (C-06)
// The test set is scored once. --assemble for --set test refuses to overwrite accuracy.json unless --rescore is given.
//
// --set tune reads Alice in Wonderland (eBook 11). --set test reads Pride and Prejudice (eBook 1342).
// The path comes from --corpus, or from CORPUS_TUNE_FILE (tune) or CORPUS_FILE (test). The SHA-256 of the file
// must match the book named for the set. The path is an input only and is never written.
//
// The tuning text chooses the profiles and the tie rule. The test text is scored once, after the tie rule is
// written. The profile fit is the 10th to 90th percentile range (lo, hi), the median and the inter-quartile
// range, as in the research analysis.
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
  existsSync,
  mkdirSync,
  readFileSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { resolve } from "node:path";
import {
  REPO_ROOT,
  corpusLetters,
  loadEngine,
  mulberry32,
  parseOptions,
  runMain,
  writeResult,
} from "./measure-common.mjs";

const SETS = {
  tune: {
    label: "Alice in Wonderland",
    eBook: 11,
    sha256: "01b38ea4c710a84bc18d0bd41271a5a1a92b94e97b2812f4dece97d4a694725e",
    envName: "CORPUS_TUNE_FILE",
    seedBase: 5000011,
  },
  test: {
    label: "Pride and Prejudice",
    eBook: 1342,
    sha256: "db9ada266958b1876bb95abedc2e9531813daafcb2ff9c6cf1218d1bfe856883",
    envName: "CORPUS_FILE",
    seedBase: 7000013,
  },
};

const LENGTHS = [50, 100, 200, 400, 1000];
const SAMPLES_PER_CELL = 100;
const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");
const DATA_DIR = "app/lab/identify";
const PROFILES_PATH = resolve(REPO_ROOT, DATA_DIR, "profiles.json");
const TEST_SAMPLES_PATH = resolve(REPO_ROOT, DATA_DIR, "test-samples.json");
const ACCURACY_PATH = resolve(REPO_ROOT, DATA_DIR, "accuracy.json");
const CONFUSION_PATH = resolve(REPO_ROOT, DATA_DIR, "confusion.json");

const VALUE_OPTIONS = ["set", "corpus", "date"];
const FLAG_OPTIONS = [
  "assemble",
  "select-tie",
  "fresh",
  "dry-cells",
  "rescore",
];

// The engine modules and the shipped identification code. Loaded once per process.
let M = null;

async function loadModules() {
  return {
    rank: await loadEngine("app/lab/identify/rank.ts"),
    stats: await loadEngine("app/lab/identify/statistics.ts"),
    substitution: await loadEngine("app/engine/substitution.ts"),
    vigenere: await loadEngine("app/engine/vigenere.ts"),
    autokey: await loadEngine("app/engine/autokey.ts"),
    enigma: await loadEngine("app/engine/enigma.ts"),
    playfair: await loadEngine("app/engine/playfair.ts"),
    hill: await loadEngine("app/engine/hill.ts"),
    railfence: await loadEngine("app/engine/railfence.ts"),
    columnar: await loadEngine("app/engine/columnar.ts"),
  };
}

// Reads the book named for the set. The SHA-256 pins the exact text, so this reader does not apply the shared
// minimum size of measure-common (500000 bytes): Alice in Wonderland is 174 KB. The path is never written.
function readBook(info, path) {
  if (path === undefined || path === null || path === "") {
    throw new Error(
      `corpus path is not set: pass --corpus PATH or set ${info.envName} to a local copy of the text`,
    );
  }
  if (!existsSync(path) || !statSync(path).isFile()) {
    throw new Error(
      `corpus file not found: ${String(path).split(/[\\/]/).pop()}`,
    );
  }
  const raw = readFileSync(path);
  const sha256 = createHash("sha256").update(raw).digest("hex");
  if (sha256 !== info.sha256) {
    throw new Error(
      `corpus is not ${info.label} (eBook ${info.eBook}): SHA-256 differs`,
    );
  }
  return raw.toString("utf8");
}

function gitDirOf() {
  const out = execFileSync("git", ["rev-parse", "--git-dir"], {
    cwd: REPO_ROOT,
    encoding: "utf8",
  }).trim();
  return resolve(REPO_ROOT, out);
}

// Fisher-Yates shuffle with the seeded generator. Returns a new array.
function shuffle(rng, items) {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

function randomLetters(rng, count) {
  let out = "";
  for (let i = 0; i < count; i++) {
    out += ALPHABET[Math.floor(rng() * ALPHABET.length)];
  }
  return out;
}

// A random key for a Hill matrix of the given size, drawn until the engine accepts it.
function hillKey(rng, size, hill) {
  for (;;) {
    const key = Array.from({ length: size }, () =>
      Array.from({ length: size }, () => Math.floor(rng() * 26)),
    );
    if (hill.hillCheckKey(key).ok) {
      return key;
    }
  }
}

// Random Enigma settings: three distinct rotors, three window and ring letters, and up to ten plugboard pairs.
function enigmaSettings(rng) {
  const { enigma } = M;
  const order = shuffle(rng, enigma.ROTOR_NAMES).slice(0, 3);
  const window = randomLetters(rng, 3);
  const rings = randomLetters(rng, 3);
  const pairCount = Math.floor(rng() * (enigma.MAX_PLUG_PAIRS + 1));
  const letters = shuffle(rng, ALPHABET);
  const plugPairs = [];
  for (let q = 0; q < pairCount; q++) {
    plugPairs.push(letters[2 * q] + letters[2 * q + 1]);
  }
  return { order, window, rings, plugPairs };
}

// Encrypts the plaintext letters of one sample with the product engine for the family. Every random setting is
// drawn from the seeded generator, so a sample is the same on every run.
function encryptFamily(family, rng, plain) {
  const {
    substitution,
    vigenere,
    autokey,
    enigma,
    playfair,
    hill,
    railfence,
    columnar,
  } = M;
  switch (family) {
    case "English":
      return plain;
    case "Monoalphabetic":
      return substitution.encryptSubstitution(
        plain,
        shuffle(rng, ALPHABET).join(""),
      );
    case "Transposition": {
      if (rng() < 0.5) {
        const span = railfence.RAIL_MAX - railfence.RAIL_MIN + 1;
        return railfence.railEncrypt(
          plain,
          railfence.RAIL_MIN + Math.floor(rng() * span),
        );
      }
      const span = columnar.COLUMN_WIDTH_MAX - columnar.COLUMN_WIDTH_MIN + 1;
      const width = columnar.COLUMN_WIDTH_MIN + Math.floor(rng() * span);
      return columnar.columnarEncrypt(plain, randomLetters(rng, width));
    }
    case "Vigenere":
      return vigenere.encrypt(
        plain,
        randomLetters(rng, 2 + Math.floor(rng() * 19)),
      );
    case "Autokey": {
      const span = autokey.AUTOKEY_PRIMER_MAX - autokey.AUTOKEY_PRIMER_MIN + 1;
      const count = autokey.AUTOKEY_PRIMER_MIN + Math.floor(rng() * span);
      return autokey.autokeyEncrypt(plain, randomLetters(rng, count));
    }
    case "Enigma":
      return enigma.enigmaEncrypt(plain, enigmaSettings(rng));
    case "Playfair":
      return playfair.playfairEncrypt(
        plain,
        randomLetters(rng, 7 + Math.floor(rng() * 6)),
      );
    case "Hill2":
    case "Hill3": {
      const size = family === "Hill2" ? 2 : 3;
      return hill.hillEncryptBlocks(plain, hillKey(rng, size, hill));
    }
    default:
      throw new Error(`unknown family ${family}`);
  }
}

// The seed rule of the research run: the set, the length, the index and the family all change it.
function seedFor(info, length, index, familyIndex) {
  return (
    info.seedBase + length * 7919 + index * 104729 + familyIndex * 15485863
  );
}

// One cell: 100 samples of one family at one length. Each sample takes a span of the book, encrypts its first
// `length` letters, and measures the nine statistics. Output with exactly `length` letters.
function runCell(info, letters, family, length) {
  const familyIndex = M.rank.FAMILY_NAMES.indexOf(family);
  const samples = [];
  for (let index = 0; index < SAMPLES_PER_CELL; index++) {
    const rng = mulberry32(seedFor(info, length, index, familyIndex));
    const span = Math.floor(rng() * (letters.length - length - 2));
    const plain = letters.slice(span, span + length);
    const cipher = encryptFamily(family, rng, plain).slice(0, length);
    if (cipher.length !== length || !/^[A-Z]+$/.test(cipher)) {
      throw new Error(
        `${family} at ${length} letters: sample ${index} has ${cipher.length} letters`,
      );
    }
    const values = Array.from(cipher, (ch) => ch.charCodeAt(0) - 65);
    samples.push({
      family,
      length,
      t: index,
      stats: M.stats.measureStatistics(values),
    });
  }
  return { set: info.label, family, length, samples };
}

function cellPath(cellDir, setName, family, length) {
  return resolve(cellDir, `${setName}-${family}-${length}.json`);
}

// The samples of every cell of the set, read from the local results folder. Every cell must exist.
function readCells(cellDir, setName) {
  const samples = [];
  for (const family of M.rank.FAMILY_NAMES) {
    for (const length of LENGTHS) {
      const path = cellPath(cellDir, setName, family, length);
      if (!existsSync(path)) {
        throw new Error(`cell missing: ${family} at ${length} letters`);
      }
      const cell = JSON.parse(readFileSync(path, "utf8"));
      if (cell.samples.length !== SAMPLES_PER_CELL) {
        throw new Error(`cell incomplete: ${family} at ${length} letters`);
      }
      samples.push(...cell.samples);
    }
  }
  return samples;
}

// The 10th, median and 90th percentiles and the inter-quartile range, by linear interpolation as in research.
function quantile(sorted, p) {
  const pos = (sorted.length - 1) * p;
  const lo = Math.floor(pos);
  const hi = Math.ceil(pos);
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (pos - lo);
}

function buildProfiles(samples, info, asOf) {
  const families = {};
  for (const family of M.rank.FAMILY_NAMES) {
    families[family] = {};
    for (const length of M.rank.PROFILE_LENGTHS) {
      const rows = samples.filter(
        (s) => s.family === family && s.length === length,
      );
      const byStat = {};
      for (const stat of M.stats.STATISTIC_NAMES) {
        const xs = rows
          .map((r) => r.stats[stat])
          .filter((v) => v !== null)
          .sort((a, b) => a - b);
        if (xs.length !== SAMPLES_PER_CELL) {
          throw new Error(
            `${family} at ${length}: ${stat} has ${xs.length} values`,
          );
        }
        byStat[stat] = {
          lo: quantile(xs, 0.1),
          hi: quantile(xs, 0.9),
          med: quantile(xs, 0.5),
          iqr: Math.max(1e-9, quantile(xs, 0.75) - quantile(xs, 0.25)),
        };
      }
      families[family][String(length)] = byStat;
    }
  }
  return {
    source: {
      asOf,
      title: info.label,
      eBook: info.eBook,
      sha256: info.sha256,
      samplesPerCell: SAMPLES_PER_CELL,
    },
    fit: {
      lo: "10th percentile",
      hi: "90th percentile",
      med: "median",
      iqr: "75th minus 25th percentile, floor 1e-9",
    },
    lengths: [...M.rank.PROFILE_LENGTHS],
    families,
  };
}

// The four candidate tie rules. Each one decides whether the report holds the top two families.
// R0: never. R1: Autokey and Enigma as the top two, at 200 to 400 letters. R2: the top two tie, with equal
// inside counts and distances within tol. R3: R1 or R2.
const AUTOKEY = "Autokey";
const ENIGMA = "Enigma";
const PAGE_LENGTHS = [200, 400, 1000];

function isAutokeyEnigma(first, second) {
  return (
    (first.family === AUTOKEY && second.family === ENIGMA) ||
    (first.family === ENIGMA && second.family === AUTOKEY)
  );
}

function tieR1(candidates, length) {
  const { TIE_BAND_MIN, TIE_BAND_MAX } = M.rank;
  return (
    length >= TIE_BAND_MIN &&
    length <= TIE_BAND_MAX &&
    isAutokeyEnigma(candidates[0], candidates[1])
  );
}

function tieR2(candidates, tol) {
  const [first, second] = candidates;
  return (
    first.inside === second.inside &&
    Math.abs(first.distance - second.distance) <= tol
  );
}

const TIE_RULES = [
  { name: "R0", tol: null, pair: () => false },
  { name: "R1", tol: null, pair: (c, length) => tieR1(c, length) },
  { name: "R2", tol: 0.25, pair: (c) => tieR2(c, 0.25) },
  { name: "R2", tol: 0.5, pair: (c) => tieR2(c, 0.5) },
  { name: "R2", tol: 1.0, pair: (c) => tieR2(c, 1.0) },
  {
    name: "R3",
    tol: 0.25,
    pair: (c, length) => tieR1(c, length) || tieR2(c, 0.25),
  },
  {
    name: "R3",
    tol: 0.5,
    pair: (c, length) => tieR1(c, length) || tieR2(c, 0.5),
  },
  {
    name: "R3",
    tol: 1.0,
    pair: (c, length) => tieR1(c, length) || tieR2(c, 1.0),
  },
];

// Chooses the tie rule on the tuning samples at the lengths the page ranks (200, 400 and 1000 letters).
// The score is expected credit: a single reported family that is right scores 2 halves, and a two-family
// report that holds the true family scores 1 half, because a learner choosing between the two is right half
// the time. The literal share (true family inside the report) is printed beside it. The share alone always
// favours the wider report, so it cannot choose a tie rule. Ties go to the simpler rule, in TIE_RULES order.
function selectTie(samples, profiles) {
  const rows = [];
  for (const rule of TIE_RULES) {
    let n = 0;
    let literalHits = 0;
    let pairReports = 0;
    let creditHalves = 0;
    for (const sample of samples) {
      if (!PAGE_LENGTHS.includes(sample.length)) continue;
      const candidates = M.rank.rankFamilyCore(
        sample.stats,
        sample.length,
        profiles,
      );
      const pair = rule.pair(candidates, sample.length);
      const reported = pair ? [candidates[0], candidates[1]] : [candidates[0]];
      n++;
      if (pair) pairReports++;
      if (reported.some((c) => c.family === sample.family)) {
        literalHits++;
        creditHalves += pair ? 1 : 2;
      }
    }
    rows.push({
      name: rule.name,
      tol: rule.tol,
      samples: n,
      literalShare: literalHits / n,
      pairReportShare: pairReports / n,
      expectedCredit: creditHalves / (2 * n),
      creditHalves,
    });
  }
  let best = rows[0];
  for (const row of rows) {
    if (row.creditHalves > best.creditHalves) best = row;
  }
  console.log("rule  tol   literal share  pair reports  expected credit");
  for (const row of rows) {
    const tol = row.tol === null ? "  -" : row.tol.toFixed(2);
    console.log(
      `${row.name}    ${tol}  ${(row.literalShare * 100).toFixed(2).padStart(8)}%  ${(row.pairReportShare * 100).toFixed(2).padStart(10)}%  ${(row.expectedCredit * 100).toFixed(2).padStart(12)}%`,
    );
  }
  console.log(
    `chosen: ${best.name}${best.tol === null ? "" : ` tol ${best.tol}`} (samples ${best.samples} per row, highest expected credit; ties go to the earlier row)`,
  );
  return best;
}

// The test-text scoring, with the shipped ranking and the chosen tie rule. The ranking gives top-1 and top-2.
// The tie rule gives the reported set, shown at 200 letters and above only.
async function scoreTest(samples, profiles) {
  const tieRule = await loadEngine(`${DATA_DIR}/tieRule.ts`);
  const byLength = [];
  const confusion = [];
  for (const length of LENGTHS) {
    const rows = samples.filter((s) => s.length === length);
    const counts = M.rank.FAMILY_NAMES.map(() =>
      M.rank.FAMILY_NAMES.map(() => 0),
    );
    let top1 = 0;
    let top2 = 0;
    let reportedTrue = 0;
    let pairReports = 0;
    let creditHalves = 0;
    const pageLength = length >= M.rank.SHORT_TEXT_LIMIT;
    for (const sample of rows) {
      let candidates;
      let reported = null;
      if (pageLength) {
        const result = M.rank.rankFamilies(sample.stats, length, profiles);
        if (result.status !== "ranked") {
          throw new Error(
            `${sample.family} at ${length} letters: ${result.status}`,
          );
        }
        candidates = result.candidates;
        reported = tieRule.applyTieRule(candidates, result.lengthUsed);
      } else {
        candidates = M.rank.rankFamilyCore(sample.stats, length, profiles);
      }
      const trueIndex = M.rank.FAMILY_NAMES.indexOf(sample.family);
      const topIndex = M.rank.FAMILY_NAMES.indexOf(candidates[0].family);
      counts[trueIndex][topIndex]++;
      if (candidates[0].family === sample.family) top1++;
      if (candidates.slice(0, 2).some((c) => c.family === sample.family))
        top2++;
      if (reported !== null) {
        if (reported.length === 2) pairReports++;
        if (reported.includes(sample.family)) {
          reportedTrue++;
          creditHalves += reported.length === 1 ? 2 : 1;
        }
      }
    }
    const n = rows.length;
    const row = {
      length,
      belowPageLimit: !pageLength,
      samples: n,
      top1,
      top2,
      top1Rate: top1 / n,
      top2Rate: top2 / n,
    };
    if (pageLength) {
      row.tie = {
        reportedTrue,
        reportedRate: reportedTrue / n,
        twoFamilyReports: pairReports,
        expectedCreditHalves: creditHalves,
        expectedCreditRate: creditHalves / (2 * n),
      };
    }
    byLength.push(row);
    confusion.push({ length, counts });
  }
  return { tieRule, byLength, confusion };
}

function writeTestSamples(path, asOf, samples) {
  const lines = samples.map(
    (s) =>
      `{"family":${JSON.stringify(s.family)},"length":${s.length},"t":${s.t},"stats":${JSON.stringify(s.stats)}}`,
  );
  writeFileSync(
    path,
    `{\n"asOf": ${JSON.stringify(asOf)},\n"set": "test",\n"source": ${JSON.stringify({ title: SETS.test.label, eBook: SETS.test.eBook, sha256: SETS.test.sha256 })},\n"samples": [\n${lines.join(",\n")}\n]\n}\n`,
    "utf8",
  );
}

async function main() {
  const options = parseOptions(process.argv.slice(2), {
    valueNames: VALUE_OPTIONS,
    flagNames: FLAG_OPTIONS,
  });
  const info = SETS[options.set];
  if (info === undefined) {
    throw new Error("--set must be tune or test");
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(options.date ?? "")) {
    throw new Error("--date must be YYYY-MM-DD");
  }
  if (options["select-tie"] && options.set !== "tune") {
    throw new Error("--select-tie runs on the tuning set only");
  }
  if (options.assemble && options["select-tie"]) {
    throw new Error("use --assemble or --select-tie, not both");
  }
  // The test set is scored once (C-06). Refuse before any cell is measured or any file is written.
  if (
    options.assemble &&
    options.set === "test" &&
    existsSync(ACCURACY_PATH) &&
    !options.rescore
  ) {
    throw new Error(
      "accuracy.json already holds the test scoring. The test set is scored once. Pass --rescore to overwrite it.",
    );
  }

  const letters = corpusLetters(
    readBook(info, options.corpus ?? process.env[info.envName]),
  );
  const cellDir = resolve(gitDirOf(), "phase4-measure", "measure-identify");
  const cells = [];
  for (const family of [
    "English",
    "Monoalphabetic",
    "Transposition",
    "Vigenere",
    "Autokey",
    "Enigma",
    "Playfair",
    "Hill2",
    "Hill3",
  ]) {
    for (const length of LENGTHS) cells.push({ family, length });
  }

  if (options["dry-cells"]) {
    console.log(
      `${options.set}: ${cells.length} cells, ${cells.length * SAMPLES_PER_CELL} samples, ${letters.length} letters in the text, SHA-256 matches`,
    );
    return 0;
  }

  M = await loadModules();
  mkdirSync(cellDir, { recursive: true });
  for (const { family, length } of cells) {
    const path = cellPath(cellDir, options.set, family, length);
    if (!options.fresh && existsSync(path)) continue;
    writeResult(path, runCell(info, letters, family, length));
  }
  console.log(`${options.set}: ${cells.length} cells complete`);

  if (options.set === "tune" && options["select-tie"]) {
    const profiles = JSON.parse(readFileSync(PROFILES_PATH, "utf8"));
    const guard = M.rank.guardProfiles(profiles);
    if (!guard.ok) throw new Error(`profiles invalid at ${guard.path}`);
    selectTie(readCells(cellDir, options.set), profiles);
    return 0;
  }

  if (options.assemble && options.set === "tune") {
    const profiles = buildProfiles(
      readCells(cellDir, options.set),
      info,
      options.date,
    );
    const guard = M.rank.guardProfiles(profiles);
    if (!guard.ok) throw new Error(`profiles invalid at ${guard.path}`);
    writeResult(PROFILES_PATH, profiles);
    console.log(`wrote ${PROFILES_PATH}`);
    return 0;
  }

  if (options.assemble && options.set === "test") {
    const samples = readCells(cellDir, options.set);
    const profiles = JSON.parse(readFileSync(PROFILES_PATH, "utf8"));
    const guard = M.rank.guardProfiles(profiles);
    if (!guard.ok) throw new Error(`profiles invalid at ${guard.path}`);
    const { tieRule, byLength, confusion } = await scoreTest(samples, profiles);
    writeTestSamples(TEST_SAMPLES_PATH, options.date, samples);
    writeResult(ACCURACY_PATH, {
      asOf: options.date,
      source: { title: info.label, eBook: info.eBook, sha256: info.sha256 },
      profiles: "app/lab/identify/profiles.json, measured on the tuning text",
      tieRule: tieRule.TIE_RULE_NAME,
      tieTol: tieRule.TIE_TOL,
      samplesPerLength: M.rank.FAMILY_NAMES.length * SAMPLES_PER_CELL,
      byLength,
    });
    writeResult(CONFUSION_PATH, {
      asOf: options.date,
      rows: "true family",
      columns: "top-1 family from the ranking",
      families: [...M.rank.FAMILY_NAMES],
      byLength: confusion,
    });
    console.log(
      `wrote ${TEST_SAMPLES_PATH}, ${ACCURACY_PATH}, ${CONFUSION_PATH}`,
    );
    return 0;
  }
  return 0;
}

void runMain(main);
