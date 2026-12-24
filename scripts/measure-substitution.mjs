#!/usr/bin/env node
// Measures how often the simple substitution search recovers the key, at each text length, and writes
// the result as JSON. The search is the page's own runRestarts (app/engine/substitution-search.ts), scored
// with the page's own quadgram table (app/analysis/data/english-quadgrams.q8, with its meta record, loaded
// by loadQuadgrams in app/algorithms/substitution/quadgrams.ts, the same loader the search worker uses).
// The encryption and decryption are the page's own (app/engine/substitution.ts). Nothing is copied.
//
// Usage, one part of one length:
//   node scripts/measure-substitution.mjs --corpus PATH --out PATH --date YYYY-MM-DD --seed N \
//     --texts N --length N [--restarts N] [--part I --of K] [--purpose grid|restart-study]
// Usage, combine the part files of every cell into the committed table:
//   node scripts/measure-substitution.mjs --combine --corpus PATH --parts DIR --out PATH \
//     --date YYYY-MM-DD --seed N
//
// --corpus may be replaced by CORPUS_FILE in the environment. The corpus is the local text of
// Pride and Prejudice (Project Gutenberg eBook 1342). Its path is an input only and is never written;
// only its sha256 is recorded.
//
// Method. Text i of length L is drawn from its own seeded generator, mixed from the run seed, L and i.
// So text i is the same whatever the total number of texts, and a part (an equal range of indexes) gives
// the same counts as the whole range in one run. For each text: a start is drawn from the corpus letters,
// a random permutation of the alphabet is drawn as the key, the window is encrypted with the page's
// encryptSubstitution, and the search is run with a search seed drawn from the same generator.
//
// Success. The best candidate of the run (bestCandidate: the highest score, the earliest restart on a
// tie) decrypts the ciphertext, with decryptSubstitution, to exactly the plaintext letters of the sample.
// Only letters that occur in the sample can change that decryption, so a letter that never occurs in the
// text cannot be determined and does not count against the search.
//
// Combine checks. Every part of a cell must come from the same corpus, seed and date, and the parts must
// tile the texts range exactly with no gap or overlap. The combined successes must not exceed the texts,
// and each cell must reach its minimum texts count.
import { readdirSync, readFileSync } from "node:fs";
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
const SOURCE = {
  title: "Pride and Prejudice",
  author: "Jane Austen",
  url: "https://www.gutenberg.org/cache/epub/1342/pg1342.txt",
  licence: "Public domain in the USA, Project Gutenberg eBook 1342",
  retrieved: "2026-12-24",
};
// The grid is the main table (20 restarts, at least 300 texts per length). The restart study is the table
// of other restart counts (at least 200 texts per cell).
const GRID = {
  lengths: [40, 80, 120, 200, 400],
  restarts: [20],
  minTexts: 300,
};
const STUDY = {
  lengths: [40, 80, 120, 200],
  restarts: [20, 60],
  minTexts: 200,
};
const PURPOSES = ["grid", "restart-study"];
const ALPHABET_SIZE = 26;
const MIN_LENGTH = 4;
const SEED_LIMIT = 0x7fffffff;

function usage(message) {
  return new Error(
    `${message}\nusage: node scripts/measure-substitution.mjs --corpus PATH --out PATH --date YYYY-MM-DD --seed N --texts N --length N [--restarts N] [--part I --of K] [--purpose grid|restart-study]\n       node scripts/measure-substitution.mjs --combine --corpus PATH --parts DIR --out PATH --date YYYY-MM-DD --seed N`,
  );
}

function parseArguments(argv) {
  const options = parseOptions(argv, {
    valueNames: [
      "corpus",
      "out",
      "date",
      "seed",
      "texts",
      "length",
      "restarts",
      "part",
      "of",
      "purpose",
      "parts",
    ],
    flagNames: ["combine"],
  });
  if (options.out === undefined) throw usage("--out is required");
  if (options.date === undefined || !/^\d{4}-\d{2}-\d{2}$/.test(options.date)) {
    throw usage("--date must be given as YYYY-MM-DD");
  }
  if (options.seed === undefined || !/^\d+$/.test(options.seed)) {
    throw usage("--seed must be a whole number");
  }
  const seed = Number(options.seed);
  if (options.combine) {
    if (options.parts === undefined) throw usage("--combine needs --parts DIR");
    return {
      combine: true,
      out: options.out,
      date: options.date,
      seed,
      parts: options.parts,
    };
  }
  for (const name of ["texts", "length"]) {
    if (options[name] === undefined || !/^\d+$/.test(options[name])) {
      throw usage(`--${name} must be a whole number`);
    }
  }
  const texts = Number(options.texts);
  const length = Number(options.length);
  const restarts =
    options.restarts === undefined ? 20 : Number(options.restarts);
  const part = options.part === undefined ? 0 : Number(options.part);
  const of = options.of === undefined ? 1 : Number(options.of);
  if (texts < 1) throw usage("--texts must be at least 1");
  if (length < MIN_LENGTH || length > 400) {
    throw usage(
      `--length must be from ${MIN_LENGTH} to 400 (the search scores four-letter groups and at most 400 letters)`,
    );
  }
  if (!Number.isInteger(restarts) || restarts < 1 || restarts > 60) {
    throw usage("--restarts must be a whole number from 1 to 60");
  }
  if (!Number.isInteger(of) || of < 1) throw usage("--of must be at least 1");
  if (!Number.isInteger(part) || part < 0 || part >= of) {
    throw usage("--part must be a whole number from 0 to --of minus 1");
  }
  const purpose = options.purpose ?? "grid";
  if (!PURPOSES.includes(purpose)) {
    throw usage("--purpose must be grid or restart-study");
  }
  return {
    combine: false,
    out: options.out,
    date: options.date,
    seed,
    texts,
    length,
    restarts,
    part,
    of,
    purpose,
  };
}

// The seed of one text. The run seed, the length and the text index are mixed, so nearby indexes and
// lengths give unrelated generators, and the same text always gets the same generator.
function textSeed(seed, length, index) {
  let h =
    (seed >>> 0) ^
    Math.imul(length + 1, 0x27d4eb2d) ^
    Math.imul(index + 1, 0x9e3779b9);
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35) >>> 0;
  return (h ^ (h >>> 16)) >>> 0;
}

// A random permutation of the alphabet, in encryption order: index is the plain letter and the value is
// its cipher letter, as substitution.ts reads a key.
function randomKey(rng) {
  const order = Array.from({ length: ALPHABET_SIZE }, (_, i) => i);
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const held = order[i];
    order[i] = order[j];
    order[j] = held;
  }
  return order.map((index) => String.fromCharCode(65 + index)).join("");
}

// One text, from its own generator: returns true when the best candidate decrypts it exactly.
function textSucceeds(index, context) {
  const { letters, length, seed, restarts, engine, cipher, scoreFn } = context;
  const rng = mulberry32(textSeed(seed, length, index));
  const span = letters.length - length + 1;
  const start = Math.floor(rng() * span);
  const key = randomKey(rng);
  const plain = letters.slice(start, start + length);
  const ciphertext = cipher.encryptSubstitution(plain, key);
  const searchSeed = Math.floor(rng() * SEED_LIMIT);
  const result = engine.runRestarts(ciphertext, scoreFn, {
    seed: searchSeed,
    restarts,
  });
  const decrypted = cipher.decryptSubstitution(
    ciphertext,
    result.bestCandidate.key,
  );
  return decrypted === plain;
}

async function measurePart(args, text, sha256) {
  const letters = corpusLetters(text);
  if (letters.length < args.length + 1) {
    throw new Error("corpus has too few letters for this length");
  }
  const engine = await loadEngine("app/engine/substitution-search.ts");
  const cipher = await loadEngine("app/engine/substitution.ts");
  const quadgrams = await loadEngine(
    "app/algorithms/substitution/quadgrams.ts",
  );
  const binary = new Uint8Array(readFileSync(Q8_PATH));
  const meta = JSON.parse(readFileSync(META_PATH, "utf8"));
  const scoreFn = quadgrams.loadQuadgrams(binary, meta);

  const from = Math.floor((args.texts * args.part) / args.of);
  const to = Math.floor((args.texts * (args.part + 1)) / args.of);
  const context = {
    letters,
    length: args.length,
    seed: args.seed,
    restarts: args.restarts,
    engine,
    cipher,
    scoreFn,
  };
  const started = performance.now();
  let successes = 0;
  for (let index = from; index < to; index++) {
    if (textSucceeds(index, context)) successes++;
  }
  const wallSeconds = Math.round(performance.now() - started) / 1000;
  const attempted = to - from;
  const rate =
    attempted === 0 ? 0 : Math.round((successes / attempted) * 1000) / 1000;

  writeResult(args.out, {
    kind: "substitution-part",
    purpose: args.purpose,
    corpusSha256: sha256,
    date: args.date,
    seed: args.seed,
    length: args.length,
    restarts: args.restarts,
    textsTotal: args.texts,
    part: args.part,
    of: args.of,
    rangeStart: from,
    rangeEnd: to,
    attempted,
    successes,
    wallSeconds,
    script: "scripts/measure-substitution.mjs",
  });
  process.stdout.write(
    `${args.length} letters, ${args.restarts} restarts, part ${args.part} of ${args.of} (texts ${from} to ${to - 1}): ${successes} of ${attempted} recovered the key (${rate}), ${wallSeconds} s\n`,
  );
  return 0;
}

// Reads every part file in the directory and checks that each cell's parts tile its texts range.
function readParts(dir, args, sha256) {
  const parts = [];
  for (const name of readdirSync(dir)) {
    if (!name.endsWith(".json")) continue;
    const parsed = JSON.parse(readFileSync(join(dir, name), "utf8"));
    if (parsed.kind === "substitution-part") parts.push(parsed);
  }
  if (parts.length === 0) {
    throw new Error("no substitution part files were found in --parts");
  }
  for (const part of parts) {
    if (part.corpusSha256 !== sha256) {
      throw new Error(
        "a part was measured from a different corpus (sha256 differs)",
      );
    }
    if (part.seed !== args.seed) {
      throw new Error(
        `a part was measured with seed ${part.seed}, not ${args.seed}`,
      );
    }
    if (part.date !== args.date) {
      throw new Error(`a part was measured on ${part.date}, not ${args.date}`);
    }
  }
  return parts;
}

// One cell: every part with the same purpose, length, restarts and texts total.
function cellsOf(parts) {
  const cells = new Map();
  for (const part of parts) {
    const key = `${part.purpose}|${part.length}|${part.restarts}|${part.textsTotal}`;
    if (!cells.has(key)) cells.set(key, []);
    cells.get(key).push(part);
  }
  return cells;
}

// Checks that the parts of one cell tile [0, textsTotal) exactly, and returns the combined counts.
function combineCell(parts) {
  const sorted = [...parts].sort((a, b) => a.rangeStart - b.rangeStart);
  const first = sorted[0];
  let expectedStart = 0;
  let successes = 0;
  let attempted = 0;
  for (const part of sorted) {
    if (part.rangeStart !== expectedStart) {
      throw new Error(
        `the parts of ${first.length} letters (${first.purpose}, ${first.restarts} restarts) do not tile the texts: a gap or overlap at text ${expectedStart}`,
      );
    }
    expectedStart = part.rangeEnd;
    successes += part.successes;
    attempted += part.attempted;
  }
  if (expectedStart !== first.textsTotal || attempted !== first.textsTotal) {
    throw new Error(
      `the parts of ${first.length} letters (${first.purpose}, ${first.restarts} restarts) cover ${attempted} texts, not ${first.textsTotal}`,
    );
  }
  if (successes > attempted) {
    throw new Error("combined successes exceed the texts total");
  }
  return {
    letters: first.length,
    restarts: first.restarts,
    texts: attempted,
    successes,
    rate: Math.round((successes / attempted) * 1000) / 1000,
  };
}

function expectedCell(spec, length, restarts) {
  return spec.lengths.includes(length) && spec.restarts.includes(restarts);
}

function combineAll(args, sha256, corpusLetterCount) {
  const parts = readParts(args.parts, args, sha256);
  const cells = cellsOf(parts);
  const gridRows = [];
  const studyRows = [];
  for (const cell of cells.values()) {
    const combined = combineCell(cell);
    const purpose = cell[0].purpose;
    if (purpose === "grid") {
      if (!expectedCell(GRID, combined.letters, combined.restarts)) {
        throw new Error(
          `unexpected grid cell: ${combined.letters} letters, ${combined.restarts} restarts`,
        );
      }
      if (combined.texts < GRID.minTexts) {
        throw new Error(
          `grid cell ${combined.letters} letters has ${combined.texts} texts, at least ${GRID.minTexts} are needed`,
        );
      }
      gridRows.push(combined);
    } else {
      if (!expectedCell(STUDY, combined.letters, combined.restarts)) {
        throw new Error(
          `unexpected restart study cell: ${combined.letters} letters, ${combined.restarts} restarts`,
        );
      }
      if (combined.texts < STUDY.minTexts) {
        throw new Error(
          `study cell ${combined.letters} letters, ${combined.restarts} restarts has ${combined.texts} texts, at least ${STUDY.minTexts} are needed`,
        );
      }
      studyRows.push(combined);
    }
  }
  const sortRows = (rows) =>
    rows.sort((a, b) => a.letters - b.letters || a.restarts - b.restarts);
  const grid = sortRows(gridRows);
  const study = sortRows(studyRows);
  if (grid.length !== GRID.lengths.length) {
    throw new Error(
      `the grid needs ${GRID.lengths.length} lengths, found ${grid.length}`,
    );
  }
  if (study.length !== STUDY.lengths.length * STUDY.restarts.length) {
    throw new Error(
      `the restart study needs ${STUDY.lengths.length * STUDY.restarts.length} cells, found ${study.length}`,
    );
  }
  const shape = (row) => ({
    letters: row.letters,
    texts: row.texts,
    successes: row.successes,
    rate: row.rate,
  });
  writeResult(args.out, {
    source: {
      ...SOURCE,
      corpusSha256: sha256,
      corpusLetters: corpusLetterCount,
    },
    measured: args.date,
    seed: args.seed,
    restarts: GRID.restarts[0],
    measure: {
      ranking:
        "runRestarts from app/engine/substitution-search.ts, scored with the quadgram table app/analysis/data/english-quadgrams.q8 (loadQuadgrams)",
      success:
        "the best candidate (highest score, earliest restart on a tie) decrypts the ciphertext to exactly the plaintext letters of the sample. Only letters that occur in the sample can change the decryption, so a letter that never occurs cannot be determined and does not count",
      sampling:
        "text i of length L is drawn from its own generator seeded from the run seed, L and i, so a part gives the same counts as the whole range",
      script: "scripts/measure-substitution.mjs",
    },
    rows: grid.map(shape),
    restartStudy: {
      rows: study.map((row) => ({ ...shape(row), restarts: row.restarts })),
    },
  });
  process.stdout.write(
    `combined ${grid.length} grid rows and ${study.length} restart study rows into ${args.out}\n`,
  );
  return 0;
}

// The corpus path: the value after --corpus, else CORPUS_FILE, else undefined. The corpus check reads it
// before the other arguments are parsed, so a missing corpus refuses first.
function corpusPathOf(argv) {
  const index = argv.indexOf("--corpus");
  if (index >= 0) return argv[index + 1];
  return process.env.CORPUS_FILE;
}

async function main() {
  const argv = process.argv.slice(2);
  const { text, sha256 } = checkCorpus(corpusPathOf(argv));
  const args = parseArguments(argv);
  if (args.combine) {
    return combineAll(args, sha256, corpusLetters(text).length);
  }
  return measurePart(args, text, sha256);
}

void runMain(main);
