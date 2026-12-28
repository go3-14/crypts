// The rail fence foundation: practice data with its hidden count, the zigzag trace, the share payload, the
// brute-force ranking over rail counts and the attack row.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, test } from "vitest";
import meta from "../../app/analysis/data/english-quadgrams.meta.json";
import { RAIL_ATTACK_ROWS } from "../../app/algorithms/rail-fence/attack-rows";
import { rankRails } from "../../app/algorithms/rail-fence/attacks/bruteForceRails";
import {
  RAIL_EXAMPLE,
  RAIL_WORKED_RAILS,
  RAIL_WORKED_TEXT,
} from "../../app/algorithms/rail-fence/examples";
import { RAIL_MANIFEST } from "../../app/algorithms/rail-fence/manifest";
import {
  RAIL_PRACTICE,
  RAIL_PRACTICE_LETTERS,
  RAIL_PRACTICE_PASSAGE,
  railPracticeDefaultView,
} from "../../app/algorithms/rail-fence/practice";
import { RAIL_LISTING_LINES } from "../../app/algorithms/rail-fence/listing";
import {
  applyRailPayload,
  buildRailPayload,
} from "../../app/algorithms/rail-fence/share";
import { buildRailTrace } from "../../app/algorithms/rail-fence/trace";
import {
  RAIL_MAX,
  RAIL_MIN,
  railDecrypt,
  railEncrypt,
  railGrid,
} from "../../app/engine/railfence";
import { loadQuadgrams } from "../../app/algorithms/substitution/quadgrams";
import { traceViolations } from "../../app/trace/invariants";
import type { GridPane, TapePane } from "../../app/trace/types";

const BINARY_PATH = fileURLToPath(
  new URL("../../app/analysis/data/english-quadgrams.q8", import.meta.url),
);

const LISTING_IDS = new Set(RAIL_LISTING_LINES.map((line) => line.id));

function lettersOnly(text: string): string {
  return text.replace(/[^A-Za-z]/g, "").toUpperCase();
}

function sortedCounts(text: string): string {
  return Array.from(lettersOnly(text)).sort().join("");
}

function score() {
  return loadQuadgrams(new Uint8Array(readFileSync(BINARY_PATH)), meta);
}

describe("rail fence practice", () => {
  test("the practice passage is 104 letters and the stored ciphertext is the engine's read-off with 4 rails", () => {
    expect(lettersOnly(RAIL_PRACTICE_PASSAGE)).toHaveLength(
      RAIL_PRACTICE_LETTERS,
    );
    expect(RAIL_PRACTICE.letters).toBe(RAIL_PRACTICE_LETTERS);
    expect(RAIL_PRACTICE.hiddenRails).toBe(4);
    expect(RAIL_PRACTICE.ciphertext).toBe(
      railEncrypt(RAIL_PRACTICE_PASSAGE, 4),
    );
    expect(railDecrypt(RAIL_PRACTICE.ciphertext, 4)).toBe(
      lettersOnly(RAIL_PRACTICE_PASSAGE),
    );
  });

  test("the default practice view has no hiddenRails field and no rail count", () => {
    const view = railPracticeDefaultView();
    expect(view).not.toHaveProperty("hiddenRails");
    expect(JSON.stringify(view)).not.toContain("hiddenRails");
    expect(view.ciphertext).toBe(RAIL_PRACTICE.ciphertext);
    expect(view.letters).toBe(RAIL_PRACTICE_LETTERS);
  });

  test("the manifest slug is rail-fence and the working example is the 3 rail worked text", () => {
    expect(RAIL_MANIFEST.slug).toBe("rail-fence");
    expect(RAIL_EXAMPLE.plaintext).toBe(RAIL_WORKED_TEXT);
    expect(RAIL_EXAMPLE.rails).toBe(RAIL_WORKED_RAILS);
    expect(railEncrypt(RAIL_WORKED_TEXT, RAIL_WORKED_RAILS)).toBe(
      "WECRLTEERDSOEEFEAOCAIVDEN",
    );
  });
});

describe("rail fence trace", () => {
  test("the working example trace has no trace violations", () => {
    const trace = buildRailTrace({
      text: RAIL_WORKED_TEXT,
      rails: RAIL_WORKED_RAILS,
    });
    expect(traceViolations(trace, LISTING_IDS)).toEqual([]);
  });

  test("the grid has one row per rail and one column per letter, and every letter is placed", () => {
    const trace = buildRailTrace({
      text: RAIL_WORKED_TEXT,
      rails: RAIL_WORKED_RAILS,
    });
    const last = trace.at(trace.length - 1);
    const grid = last.panes.find(
      (pane): pane is GridPane => pane.kind === "grid",
    );
    expect(grid).toMatchObject({
      kind: "grid",
      rows: 3,
      cols: 25,
      order: "row",
    });
    expect(grid?.rows).toBe(3);
    expect(grid?.cols).toBe(25);
    expect(grid?.order).toBe("row");
    const filled = (grid?.cells ?? []).filter((cell) => cell !== null);
    expect(filled).toHaveLength(25);
    expect(grid?.cells.filter((cell) => cell === null)).toHaveLength(75 - 25);
    // Rail 1 of 3 holds positions 0, 4, 8, ... of the text (a period of 2 times 3 minus 2), so its letters are fixed.
    const rail1 = [0, 4, 8, 12, 16, 20, 24].map(
      (column) => grid?.cells[column],
    );
    expect(rail1.join("")).toBe("WECRLTE");
  });

  test("the output tape reads the ciphertext and uses only grid and tape panes", () => {
    const trace = buildRailTrace({
      text: RAIL_WORKED_TEXT,
      rails: RAIL_WORKED_RAILS,
    });
    const last = trace.at(trace.length - 1);
    const out = last.panes.find((pane): pane is TapePane => pane.id === "out");
    expect(out?.cells.join("")).toBe("WECRLTEERDSOEEFEAOCAIVDEN");
    expect(out?.filled).toBe(25);
    expect(new Set(last.panes.map((pane) => pane.kind))).toEqual(
      new Set(["tape", "grid"]),
    );
  });

  test("an empty text gives a trace with no violations", () => {
    const trace = buildRailTrace({ text: "", rails: RAIL_WORKED_RAILS });
    expect(traceViolations(trace, LISTING_IDS)).toEqual([]);
  });

  test("the grid rows match the engine's railGrid for the working example", () => {
    const trace = buildRailTrace({
      text: RAIL_WORKED_TEXT,
      rails: RAIL_WORKED_RAILS,
    });
    const last = trace.at(trace.length - 1);
    const grid = last.panes.find(
      (pane): pane is GridPane => pane.kind === "grid",
    );
    const rows = railGrid(RAIL_WORKED_TEXT, RAIL_WORKED_RAILS);
    rows.forEach((row, r) => {
      row.forEach((cell, k) => {
        expect(grid?.cells[r * 25 + k] ?? null).toBe(cell);
      });
    });
  });
});

describe("rail fence share payload", () => {
  test("the working example round trips with the count in k only", () => {
    const payload = buildRailPayload({
      mode: "encrypt",
      stepId: "enc/start",
      text: RAIL_WORKED_TEXT,
      rails: 3,
      sectionId: null,
    });
    expect(payload.a).toBe("rail");
    expect(payload.k).toBe("3");
    const back = applyRailPayload(payload);
    expect(back.ok).toBe(true);
    if (back.ok) {
      expect(back.state.rails).toBe(3);
      expect(back.state.text).toBe(RAIL_WORKED_TEXT);
    }
  });

  test("the payload has no practice count and a count outside 2 to 10 is refused", () => {
    const payload = buildRailPayload({
      mode: "encrypt",
      stepId: "enc/start",
      text: "ABC",
      rails: 3,
      sectionId: null,
    });
    expect(JSON.stringify(payload)).not.toContain("hidden");
    expect(applyRailPayload({ ...payload, k: "11" })).toEqual({
      ok: false,
      reason: "cannot-read",
    });
    expect(applyRailPayload({ ...payload, k: "03" })).toEqual({
      ok: false,
      reason: "cannot-read",
    });
    expect(applyRailPayload({ ...payload, a: "affine" })).toEqual({
      ok: false,
      reason: "wrong-cipher",
    });
  });
});

describe("rail fence ranking", () => {
  test("the ranking covers every count from 2 to 10 and ranks 3 first on the working ciphertext", () => {
    const ciphertext = railEncrypt(RAIL_WORKED_TEXT, RAIL_WORKED_RAILS);
    const ranked = rankRails(ciphertext, score());
    expect(
      ranked.map((candidate) => candidate.rails).sort((x, y) => x - y),
    ).toEqual(
      Array.from({ length: RAIL_MAX - RAIL_MIN + 1 }, (_, i) => RAIL_MIN + i),
    );
    expect(ranked[0]?.rails).toBe(3);
    expect(ranked[0]?.decrypt).toBe(RAIL_WORKED_TEXT);
  });

  test("every candidate decrypt has the same letter counts as the ciphertext", () => {
    const ciphertext = railEncrypt(RAIL_WORKED_TEXT, RAIL_WORKED_RAILS);
    for (const candidate of rankRails(ciphertext, score())) {
      expect(sortedCounts(candidate.decrypt)).toBe(sortedCounts(ciphertext));
    }
  });

  test("the practice ranking places the hidden count 4 first", () => {
    const ranked = rankRails(RAIL_PRACTICE.ciphertext, score());
    const rank =
      ranked.findIndex(
        (candidate) => candidate.rails === RAIL_PRACTICE.hiddenRails,
      ) + 1;
    // If this fails, the rank is the result to record in the summary. The hidden count is not changed to pass.
    expect(rank).toBe(1);
  });

  test("the attack row has the id brute-force-rails and the shared technique id", () => {
    expect(RAIL_ATTACK_ROWS).toHaveLength(1);
    expect(RAIL_ATTACK_ROWS[0]?.id).toBe("brute-force-rails");
    expect(RAIL_ATTACK_ROWS[0]?.technique.id).toBe("brute-force-keys");
    expect(RAIL_ATTACK_ROWS[0]?.demo).toBe("live-below");
  });
});
