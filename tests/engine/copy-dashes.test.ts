// Open Item 15. The copy on the six Phase 4 pages, the lab and its section files must use plain English:
// no em dash (U+2014) and no en dash (U+2013), in copy, comments or data. Every file under the six page
// folders and the lab folder is read and scanned, so a dash in a new file is caught too.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const here = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(here, "../..");

const PAGE_FOLDERS = [
  "autokey",
  "enigma",
  "playfair",
  "rail-fence",
  "columnar-transposition",
  "hill",
  "one-time-pad",
  "chacha20",
  "rc4",
] as const;

const SCANNED_ROOTS = [
  ...PAGE_FOLDERS.map((folder) => join(ROOT, "app/algorithms", folder)),
  join(ROOT, "app/lab"),
];

const DASH = /[\u2013\u2014]/;

// Every file below a folder, as absolute paths.
function filesUnder(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? filesUnder(path) : [path];
  });
}

describe("Phase 4 and 5 copy has no em dash or en dash (OI15)", () => {
  const files = SCANNED_ROOTS.flatMap(filesUnder);

  it("finds the page and lab files to scan", () => {
    // The page folders and the lab hold far more than a handful of files.
    expect(files.length).toBeGreaterThan(40);
  });

  for (const folder of PAGE_FOLDERS) {
    it(`app/algorithms/${folder} has no dash`, () => {
      const hits = filesUnder(join(ROOT, "app/algorithms", folder)).filter(
        (file) => DASH.test(readFileSync(file, "utf8")),
      );
      expect(hits.map((file) => relative(ROOT, file))).toEqual([]);
    });
  }

  it("app/lab has no dash", () => {
    const hits = filesUnder(join(ROOT, "app/lab")).filter((file) =>
      DASH.test(readFileSync(file, "utf8")),
    );
    expect(hits.map((file) => relative(ROOT, file))).toEqual([]);
  });
});
