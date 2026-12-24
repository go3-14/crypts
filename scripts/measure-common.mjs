// Shared helpers for the measuring scripts (scripts/measure-caesar.mjs and the later ones).
// Node built-ins, plus the Vite package already installed for the app. Nothing here is written to
// the repository except the output file a script names on its command line.
//
// Contents:
//   parseOptions      long options: --name value, and --flag for boolean options
//   checkCorpus       the four refusals, in order: path unset, file missing, too small, no markers
//   corpusLetters     the A to Z letters between the *** START and *** END marker lines
//   mulberry32        a seeded generator, so a run with the same seed draws the same samples
//   sha256File        the digest recorded in each output file
//   loadEngine        the only runnerImport call: loads an app TypeScript module as-is
//   writeResult       writes the JSON output, and is called only after every computation succeeded
//   runMain           prints a failure to stderr and exits non-zero
//
// The corpus file is a local input. Its path is never written into a committed file; only its sha256
// is recorded.
import { createHash } from "node:crypto";
import {
  existsSync,
  mkdirSync,
  readFileSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { runnerImport } from "vite";

export const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
export const MIN_CORPUS_BYTES = 500000;

// Parses argv into a plain object. Options in valueNames take the next argument as their value.
// Options in flagNames are booleans. Anything else is an error, so a typo never runs silently.
export function parseOptions(argv, { valueNames, flagNames }) {
  const options = {};
  for (const name of flagNames) options[name] = false;
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (!arg.startsWith("--")) {
      throw new Error(`unexpected argument: ${arg}`);
    }
    const name = arg.slice(2);
    if (flagNames.includes(name)) {
      options[name] = true;
    } else if (valueNames.includes(name)) {
      const value = argv[i + 1];
      if (value === undefined || value.startsWith("--")) {
        throw new Error(`--${name} needs a value`);
      }
      options[name] = value;
      i++;
    } else {
      throw new Error(`unknown option: --${name}`);
    }
  }
  return options;
}

// The four checks of the corpus, in order. Returns the file's text and sha256 when every check passes.
// Each failure throws an Error whose message begins with the named problem, so the caller can print
// it. The file is read only after the size and path checks pass.
export function checkCorpus(path) {
  if (path === undefined || path === null || path === "") {
    throw new Error(
      "corpus path is not set: pass --corpus PATH or set CORPUS_FILE to a local copy of the text",
    );
  }
  if (!existsSync(path) || !statSync(path).isFile()) {
    throw new Error(`corpus file not found: ${basenameOf(path)}`);
  }
  const bytes = statSync(path).size;
  if (bytes < MIN_CORPUS_BYTES) {
    throw new Error(
      `corpus file is too small: ${bytes} bytes, at least ${MIN_CORPUS_BYTES} are needed`,
    );
  }
  const raw = readFileSync(path);
  const text = raw.toString("utf8");
  if (!/^\*\*\* START/m.test(text) || !/^\*\*\* END/m.test(text)) {
    throw new Error(
      "corpus has no START or END marker line (expected lines beginning *** START and *** END)",
    );
  }
  return {
    text,
    bytes,
    sha256: createHash("sha256").update(raw).digest("hex"),
  };
}

// The file name without its folders, so an error never prints a local directory.
function basenameOf(path) {
  return String(path).split(/[\\/]/).pop();
}

// The letters between the START and END marker lines, A to Z only, folded to capitals. Case, digits,
// punctuation and every other character are dropped, as the scoring ignores them.
export function corpusLetters(text) {
  const startMatch = /^\*\*\* START[^\n]*\n/m.exec(text);
  const endMatch = /^\*\*\* END/m.exec(text);
  if (startMatch === null || endMatch === null) {
    throw new Error("corpus has no START or END marker line");
  }
  if (endMatch.index <= startMatch.index) {
    throw new Error("the *** START marker is not before the *** END marker");
  }
  const body = text.slice(
    startMatch.index + startMatch[0].length,
    endMatch.index,
  );
  return body.replace(/[^A-Za-z]/g, "").toUpperCase();
}

// Mulberry32: a small, seeded, deterministic generator. It returns a function that yields numbers in
// [0, 1). The same seed always yields the same sequence.
export function mulberry32(seed) {
  let state = seed >>> 0;
  return function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function sha256File(path) {
  return createHash("sha256").update(readFileSync(path)).digest("hex");
}

// Loads an app TypeScript module by its path relative to the repository root, through Vite's
// runnerImport. The API is experimental. There is no fallback: if the import fails, the error is
// returned to the caller unchanged. Vite's config file is not read, and logs are silent.
export async function loadEngine(relativePath) {
  const absolute = resolve(REPO_ROOT, relativePath);
  const result = await runnerImport(absolute, {
    configFile: false,
    root: REPO_ROOT,
    logLevel: "silent",
  });
  return result.module;
}

// Writes the JSON output with a trailing newline. Call it only after every computation has succeeded,
// so a failed run leaves no partial file behind.
export function writeResult(outPath, json) {
  mkdirSync(dirname(resolve(outPath)), { recursive: true });
  writeFileSync(outPath, `${JSON.stringify(json, null, 2)}\n`, "utf8");
}

// Runs the script's main function. A failure prints its message to stderr and exits with code 1.
// A success exits with code 0, because runnerImport keeps a Vite server open and returns no handle to
// close it.
export async function runMain(main) {
  try {
    const code = await main();
    process.exit(code ?? 0);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    process.stderr.write(`${message}\n`);
    process.exit(1);
  }
}
