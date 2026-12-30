#!/usr/bin/env node
// Measures how often the reused-pad tool ranks the true position of a crib first, or in the top five, and writes
// the counts to app/analysis/data/reused-pad-reliability.json. The ranking is the product's own rankPositions.
//
// Usage: node scripts/measure-reused-pad.mjs --corpus PATH --date YYYY-MM-DD --seed N [--out PATH]
//
// --corpus may be replaced by CORPUS_FILE in the environment. The corpus is a local copy of Moby-Dick (Project
// Gutenberg eBook 2701), checked against CORPUS_SHA256. Its path is never written. The ranking method was chosen
// on passages from another book (.planning/phases/05-stream-ciphers/05-RESEARCH.md), so this text is held out.
//
// Method. The story text, from its first sentence on, has its curly quotes, dashes and accents turned into ASCII,
// its italic marks removed and its white space collapsed. Each trial draws two separate stretches of the text as
// messages, a random pad for both, and a crib cut from the first message at a random place. A crib is any run of
// characters, so it can start inside a word. Nothing is counted out: every trial is in the figures.
import { resolve } from "node:path";
import {
  REPO_ROOT,
  checkCorpus,
  loadEngine,
  mulberry32,
  parseOptions,
  runMain,
  writeResult,
} from "./measure-common.mjs";

const CORPUS_SHA256 =
  "b5e88b71a1cda068e9ab1d94344c9d932338ba6da1a66def97a1aecd9cfcc87d";
const FIRST_SENTENCE = "Call me Ishmael.";
const MESSAGE_BYTES = [60, 120, 240];
const CRIB_BYTES = [3, 4, 5, 6, 8, 10, 12];
const TRIALS = 1000;
const OUT_PATH = "app/analysis/data/reused-pad-reliability.json";

// The story as printable ASCII bytes with single spaces.
function storyBytes(text) {
  const start = text.indexOf(FIRST_SENTENCE);
  const end = text.search(/^\*\*\* END/m);
  if (start < 0 || end < start) throw new Error("the story text was not found");
  const ascii = text
    .slice(start, end)
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201c\u201d]/g, '"')
    .replace(/[\u2013\u2014]/g, "--")
    .normalize("NFD")
    .replace(/_/g, "")
    .replace(/\s+/g, " ")
    .replace(/[^\x20-\x7e]/g, "");
  return new TextEncoder().encode(ascii);
}

function measureCell(engine, story, messageBytes, cribBytes, seed) {
  const random = mulberry32(seed);
  const below = (n) => Math.floor(random() * n);
  let first = 0;
  let topFive = 0;
  for (let trial = 0; trial < TRIALS; trial++) {
    const starts = story.length - messageBytes + 1;
    const startA = below(starts);
    let startB = below(starts);
    while (Math.abs(startA - startB) < messageBytes) startB = below(starts);
    const pad = Uint8Array.from({ length: messageBytes }, () => below(256));
    const encrypt = (start) => pad.map((byte, i) => byte ^ story[start + i]);
    const position = below(messageBytes - cribBytes + 1);
    const crib = story.slice(startA + position, startA + position + cribBytes);
    const xor = engine.xorOverlap(encrypt(startA), encrypt(startB));
    const place = engine
      .rankPositions(xor, crib)
      .ranked.findIndex((entry) => entry.position === position);
    if (place < 0) throw new Error("the true position was ruled out");
    if (place === 0) first++;
    if (place < 5) topFive++;
  }
  return { messageBytes, cribBytes, trials: TRIALS, first, topFive };
}

await runMain(async () => {
  const options = parseOptions(process.argv.slice(2), {
    valueNames: ["corpus", "date", "seed", "out"],
    flagNames: [],
  });
  if (!/^\d{4}-\d{2}-\d{2}$/.test(options.date ?? "")) {
    throw new Error("--date must be given as YYYY-MM-DD");
  }
  if (!/^\d+$/.test(options.seed ?? "")) {
    throw new Error("--seed must be a whole number");
  }
  const corpus = checkCorpus(options.corpus ?? process.env.CORPUS_FILE);
  if (corpus.sha256 !== CORPUS_SHA256) {
    throw new Error(`corpus sha256 is ${corpus.sha256}, not ${CORPUS_SHA256}`);
  }
  const story = storyBytes(corpus.text);
  const engine = await loadEngine("app/attacks/reusedPad.ts");
  const seed = Number(options.seed);
  const rows = MESSAGE_BYTES.flatMap((messageBytes) =>
    CRIB_BYTES.map((cribBytes) =>
      measureCell(
        engine,
        story,
        messageBytes,
        cribBytes,
        seed * 1_000_000 + messageBytes * 1000 + cribBytes,
      ),
    ),
  );
  writeResult(resolve(REPO_ROOT, options.out ?? OUT_PATH), {
    source: {
      title: "Moby-Dick; or, The Whale",
      author: "Herman Melville",
      publisher: "Project Gutenberg, eBook 2701",
      url: "https://www.gutenberg.org/ebooks/2701",
      licence: "Public domain in the United States",
      sha256: corpus.sha256,
    },
    seed,
    asOf: options.date,
    measure: {
      script: "scripts/measure-reused-pad.mjs",
      first: "trials where the true position is the first in rankPositions",
      topFive: "trials where it is one of the first five",
      crib: "a run of characters cut from one of the messages, so it is always really there",
    },
    rows,
  });
  for (const r of rows) {
    console.log(
      `${r.messageBytes} bytes, crib ${r.cribBytes}: first ${r.first}, top five ${r.topFive} of ${r.trials}`,
    );
  }
});
