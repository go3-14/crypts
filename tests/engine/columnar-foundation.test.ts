// The columnar page's data: manifest, examples, the practice text with its hidden keyword, the encrypt trace, the
// share payload and the attack row. The practice keyword never reaches the default view or a share link.
import { describe, expect, it } from "vitest";
import { COLUMNAR_MANIFEST } from "../../app/algorithms/columnar-transposition/manifest";
import { COLUMNAR_LISTING } from "../../app/algorithms/columnar-transposition/listing";
import {
  COLUMNAR_EXAMPLE,
  COLUMNAR_EXAMPLES,
  COLUMNAR_TOO_SHORT_EXAMPLE,
  COLUMNAR_TOO_SHORT_LETTERS,
} from "../../app/algorithms/columnar-transposition/examples";
import { CAESAR_EXAMPLE } from "../../app/algorithms/caesar/examples";
import {
  COLUMNAR_PRACTICE,
  COLUMNAR_PRACTICE_CIPHERTEXT,
  COLUMNAR_PRACTICE_KEYWORD,
  COLUMNAR_PRACTICE_LETTERS,
  COLUMNAR_PRACTICE_PASSAGE,
  practiceCiphertextFromEngine,
  practiceDefaultView,
} from "../../app/algorithms/columnar-transposition/practice";
import { buildColumnarTrace } from "../../app/algorithms/columnar-transposition/trace";
import {
  applyColumnarPayload,
  buildColumnarPayload,
} from "../../app/algorithms/columnar-transposition/share";
import { COLUMNAR_ATTACK_ROWS } from "../../app/algorithms/columnar-transposition/attack-rows";
import {
  ColumnarError,
  columnarEncrypt,
  columnarGrid,
  columnarOrderFromKeyword,
} from "../../app/engine/columnar";
import { lettersOf } from "../../app/engine/vigenere";
import { traceViolations } from "../../app/trace/invariants";
import type { GridPane } from "../../app/trace/types";

const LISTING_IDS = new Set(COLUMNAR_LISTING.map((line) => line.id));

describe("columnar manifest and examples", () => {
  it("declares the slug and the two notes", () => {
    expect(COLUMNAR_MANIFEST.slug).toBe("columnar-transposition");
    expect(COLUMNAR_MANIFEST.notes.map((note) => note.title)).toEqual([
      "Why the width is the keyword length",
      "Why a short last row has empty cells",
    ]);
  });

  it("uses the working example WEAREDISCOVEREDFLEEATONCE with keyword ZEBRAS", () => {
    expect(COLUMNAR_EXAMPLES).toEqual([COLUMNAR_EXAMPLE]);
    expect(COLUMNAR_EXAMPLE.plaintext).toBe("WEAREDISCOVEREDFLEEATONCE");
    expect(COLUMNAR_EXAMPLE.keyword).toBe("ZEBRAS");
    expect(
      columnarEncrypt(COLUMNAR_EXAMPLE.plaintext, COLUMNAR_EXAMPLE.keyword),
    ).toBe("EVLNACDTESEAROFODEECWIREE");
  });
});

describe("columnar too-short example", () => {
  it("is the first 30 letters of the chapter 1 opening, with keyword ZEBRAS", () => {
    const short = COLUMNAR_TOO_SHORT_EXAMPLE;
    expect(COLUMNAR_TOO_SHORT_LETTERS).toBe(30);
    expect(short.label).toBe("Too-short example, 30 letters");
    expect(short.plaintext).toHaveLength(30);
    expect(short.plaintext).toBe(
      lettersOf(CAESAR_EXAMPLE.plaintext).slice(0, 30),
    );
    expect(short.keyword).toBe("ZEBRAS");
    expect(short.sourceNote).toContain("chapter 1");
  });

  it("is not in the practice passage, so the break shows no text the learner has not reached", () => {
    expect(lettersOf(COLUMNAR_PRACTICE_PASSAGE)).not.toContain(
      COLUMNAR_TOO_SHORT_EXAMPLE.plaintext,
    );
  });
});

describe("columnar practice", () => {
  it("is 200 letters from chapter 38, with the keyword BINGLEYS", () => {
    expect(lettersOf(COLUMNAR_PRACTICE_PASSAGE)).toHaveLength(200);
    expect(COLUMNAR_PRACTICE_LETTERS).toBe(200);
    expect(COLUMNAR_PRACTICE.hiddenKeyword).toBe("BINGLEYS");
    expect(COLUMNAR_PRACTICE_KEYWORD).toBe("BINGLEYS");
  });

  it("stores the ciphertext that columnarEncrypt gives for the passage", () => {
    expect(COLUMNAR_PRACTICE_CIPHERTEXT).toBe(practiceCiphertextFromEngine());
    expect(COLUMNAR_PRACTICE_CIPHERTEXT).toBe(
      columnarEncrypt(COLUMNAR_PRACTICE_PASSAGE, "BINGLEYS"),
    );
    expect(COLUMNAR_PRACTICE_CIPHERTEXT.startsWith("OAGTOTKW")).toBe(true);
  });

  it("makes 8 whole columns of 25 letters each at the practice width", () => {
    const grid = columnarGrid(COLUMNAR_PRACTICE_PASSAGE, "BINGLEYS");
    expect(grid).toHaveLength(25);
    expect(grid.every((row) => row.length === 8)).toBe(true);
    expect(grid.flat().every((cell) => cell !== null)).toBe(true);
  });

  it("keeps the hidden keyword out of the default view", () => {
    const view = practiceDefaultView();
    expect(Object.hasOwn(view, "hiddenKeyword")).toBe(false);
    expect(JSON.stringify(view)).not.toContain("BINGLEYS");
    expect(view.ciphertext).toBe(COLUMNAR_PRACTICE_CIPHERTEXT);
  });
});

describe("columnar trace", () => {
  it("has zero traceViolations for the working example", () => {
    const trace = buildColumnarTrace(
      COLUMNAR_EXAMPLE.plaintext,
      COLUMNAR_EXAMPLE.keyword,
    );
    expect(traceViolations(trace, LISTING_IDS)).toEqual([]);
  });

  it("writes the grid with 6 columns and 5 rows, the last row short", () => {
    const trace = buildColumnarTrace(
      COLUMNAR_EXAMPLE.plaintext,
      COLUMNAR_EXAMPLE.keyword,
    );
    const last = trace.at(trace.length - 1);
    const grid = last.panes.find((pane) => pane.id === "grid") as GridPane;
    expect(grid.kind).toBe("grid");
    expect(grid.rows).toBe(5);
    expect(grid.cols).toBe(6);
    expect(grid.order).toBe("row");
    expect(grid.cells).toHaveLength(30);
    expect(grid.cells.slice(-5).every((cell) => cell === null)).toBe(true);
  });

  it("reads the output down the columns in keyword order", () => {
    const trace = buildColumnarTrace(
      COLUMNAR_EXAMPLE.plaintext,
      COLUMNAR_EXAMPLE.keyword,
    );
    const last = trace.at(trace.length - 1);
    const out = last.panes.find((pane) => pane.id === "out");
    expect(out?.kind).toBe("tape");
    if (out?.kind !== "tape") return;
    expect(out.cells.join("")).toBe(
      columnarEncrypt(COLUMNAR_EXAMPLE.plaintext, COLUMNAR_EXAMPLE.keyword),
    );
    expect(columnarOrderFromKeyword("ZEBRAS")).toEqual([4, 2, 1, 3, 5, 0]);
  });

  it("links every output cell to the grid cell it came from", () => {
    const trace = buildColumnarTrace(
      COLUMNAR_EXAMPLE.plaintext,
      COLUMNAR_EXAMPLE.keyword,
    );
    const outputSteps = Array.from({ length: trace.length }, (_, i) =>
      trace.at(i),
    ).filter((step) => step.id.startsWith("enc/o"));
    expect(outputSteps).toHaveLength(25);
    for (const step of outputSteps) {
      const link = step.links[0];
      expect(link?.to.pane).toBe("out");
      expect(link?.from[0]?.pane).toBe("grid");
    }
  });

  it("builds a trace for an empty text and a text shorter than the width", () => {
    const empty = buildColumnarTrace("", "ZEBRAS");
    expect(traceViolations(empty, LISTING_IDS)).toEqual([]);
    const short = buildColumnarTrace("AB", "ZEBRAS");
    expect(traceViolations(short, LISTING_IDS)).toEqual([]);
  });

  it("refuses a keyword the engine refuses, before any step", () => {
    expect(() => buildColumnarTrace("ABCDEF", "Z")).toThrow(ColumnarError);
    expect(() => buildColumnarTrace("ABCDEF", "ZEB RAS")).toThrow(
      ColumnarError,
    );
  });
});

describe("columnar share", () => {
  it("writes the keyword in k and the text in i, never a column order", () => {
    const payload = buildColumnarPayload({
      stepId: "enc/start",
      text: "WEAREDISCOVEREDFLEEATONCE",
      keyword: "ZEBRAS",
      sectionId: null,
    });
    expect(payload.a).toBe("columnar");
    expect(payload.k).toBe("ZEBRAS");
    expect(payload.i).toBe("WEAREDISCOVEREDFLEEATONCE");
    expect(payload).not.toHaveProperty("sec");
  });

  it("carries no keyword in i, even for the practice ciphertext", () => {
    const payload = buildColumnarPayload({
      stepId: "enc/start",
      text: COLUMNAR_PRACTICE_CIPHERTEXT,
      keyword: "",
      sectionId: null,
    });
    expect(payload.i).not.toContain("BINGLEYS");
    expect(payload.k).toBe("");
  });

  it("restores a valid payload and refuses a bad keyword or another page", () => {
    const good = applyColumnarPayload({
      v: 1,
      a: "columnar",
      m: "e",
      s: "enc/start",
      i: "WEAREDISCOVEREDFLEEATONCE",
      f: "text",
      k: "ZEBRAS",
    });
    expect(good.ok).toBe(true);
    expect(
      applyColumnarPayload({
        v: 1,
        a: "caesar",
        m: "e",
        s: "enc/start",
        i: "A",
        f: "text",
        k: "ZEBRAS",
      }),
    ).toEqual({ ok: false, reason: "wrong-cipher" });
    expect(
      applyColumnarPayload({
        v: 1,
        a: "columnar",
        m: "e",
        s: "enc/start",
        i: "A",
        f: "text",
        k: "ZEB4AS",
      }),
    ).toEqual({ ok: false, reason: "cannot-read" });
  });
});

describe("columnar attack row", () => {
  it("has one row, anagram-columns, with the shared technique id", () => {
    expect(COLUMNAR_ATTACK_ROWS).toHaveLength(1);
    const [row] = COLUMNAR_ATTACK_ROWS;
    expect(row?.id).toBe("anagram-columns");
    expect(row?.technique).toEqual({
      id: "column-anagramming",
      name: "Column anagramming",
    });
    expect(row?.cause).toBe("algorithm");
    expect(row?.feasibility).toBe("practical");
    expect(row?.demo).toBe("live-below-limited");
  });
});
