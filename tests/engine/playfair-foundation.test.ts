import { describe, expect, it } from "vitest";
import { PLAYFAIR_ATTACK_MAP } from "../../app/algorithms/playfair/attack-map";
import { PLAYFAIR_ATTACK_ROWS } from "../../app/algorithms/playfair/attack-rows";
import {
  PLAYFAIR_EXAMPLES,
  PLAYFAIR_KEYWORD,
  PLAYFAIR_TOO_SHORT_EXAMPLE,
  PLAYFAIR_WORKING_TEXT,
} from "../../app/algorithms/playfair/examples";
import { PLAYFAIR_ENCRYPT_LINES } from "../../app/algorithms/playfair/listing";
import { PLAYFAIR_MANIFEST } from "../../app/algorithms/playfair/manifest";
import {
  PLAYFAIR_PRACTICE,
  PLAYFAIR_PRACTICE_PASSAGE,
  encryptPracticePassage,
  playfairDefaultView,
} from "../../app/algorithms/playfair/practice";
import {
  applyPlayfairPayload,
  buildPlayfairPayload,
} from "../../app/algorithms/playfair/share";
import { buildPlayfairTrace } from "../../app/algorithms/playfair/trace";
import {
  playfairEncrypt,
  playfairLetterCount,
  playfairPrepare,
  playfairSquare,
} from "../../app/engine/playfair";
import { traceViolations } from "../../app/trace/invariants";

const LINE_IDS = new Set(PLAYFAIR_ENCRYPT_LINES.map((line) => line.id));

// The first n letters of the passage, cut right after the n-th letter.
function firstLetters(text: string, n: number): string {
  let seen = 0;
  for (let i = 0; i < text.length; i++) {
    const ch = text.charAt(i);
    if (/[A-Za-z]/.test(ch)) {
      seen += 1;
      if (seen === n) return text.slice(0, i + 1);
    }
  }
  return text;
}

describe("playfair foundation", () => {
  it("declares the playfair slug in the manifest", () => {
    expect(PLAYFAIR_MANIFEST.slug).toBe("playfair");
    expect(PLAYFAIR_MANIFEST.attacks).toBe(PLAYFAIR_ATTACK_ROWS);
  });

  it("builds the keyword square with I and J sharing one cell", () => {
    const square = playfairSquare(PLAYFAIR_KEYWORD).join("");
    expect(square).toBe("PLAYFIRBCDEGHKMNOQSTUVWXZ");
    expect(square).not.toContain("J");
  });

  it("gives the working example 302 letters and 155 pairs", () => {
    expect(playfairLetterCount(PLAYFAIR_WORKING_TEXT)).toBe(302);
    expect(playfairPrepare(PLAYFAIR_WORKING_TEXT)).toHaveLength(155);
  });

  it("gives the practice passage 603 letters, 612 after fillers and 306 pairs", () => {
    expect(playfairLetterCount(PLAYFAIR_PRACTICE_PASSAGE)).toBe(603);
    const pairs = playfairPrepare(PLAYFAIR_PRACTICE_PASSAGE);
    expect(pairs).toHaveLength(306);
    expect(pairs.join("")).toHaveLength(612);
  });

  it("stores the practice ciphertext as the engine's encryption with BRIGHTEN", () => {
    expect(PLAYFAIR_PRACTICE.hiddenKeyword).toBe("BRIGHTEN");
    expect(encryptPracticePassage("BRIGHTEN")).toBe(
      PLAYFAIR_PRACTICE.ciphertext,
    );
    expect(PLAYFAIR_PRACTICE.letters).toBe(603);
  });

  it("keeps the hidden keyword out of the default practice view", () => {
    const view = playfairDefaultView(PLAYFAIR_PRACTICE);
    expect(Object.keys(view)).not.toContain("hiddenKeyword");
    expect("hiddenKeyword" in view).toBe(false);
    expect(JSON.stringify(view)).not.toContain("BRIGHTEN");
  });

  it("keeps the too-short example as the first 100 letters of the working example, in plaintext", () => {
    expect(PLAYFAIR_EXAMPLES.map((example) => example.id)).toEqual([
      "analysis",
      "too-short",
    ]);
    expect(PLAYFAIR_TOO_SHORT_EXAMPLE.keyword).toBe(PLAYFAIR_KEYWORD);
    expect(PLAYFAIR_TOO_SHORT_EXAMPLE.plaintext).toBe(
      firstLetters(PLAYFAIR_WORKING_TEXT, 100),
    );
    expect(playfairLetterCount(PLAYFAIR_TOO_SHORT_EXAMPLE.plaintext)).toBe(100);
    expect(
      PLAYFAIR_WORKING_TEXT.startsWith(PLAYFAIR_TOO_SHORT_EXAMPLE.plaintext),
    ).toBe(true);
  });

  it("builds a working example trace with no violations and a 5 by 5 square", () => {
    const trace = buildPlayfairTrace({
      text: PLAYFAIR_WORKING_TEXT,
      keyword: PLAYFAIR_KEYWORD,
    });
    expect(traceViolations(trace, LINE_IDS)).toEqual([]);
    const last = trace.at(trace.length - 1);
    const grid = last.panes.find((pane) => pane.id === "square");
    expect(grid?.kind).toBe("grid");
    if (grid?.kind === "grid") {
      expect(grid.rows).toBe(5);
      expect(grid.cols).toBe(5);
      expect(grid.order).toBe("row");
      expect(grid.cells).not.toContain(null);
    }
    const out = last.panes.find((pane) => pane.id === "out");
    if (out?.kind === "tape") {
      expect(out.cells.join("")).toBe(
        playfairEncrypt(PLAYFAIR_WORKING_TEXT, PLAYFAIR_KEYWORD),
      );
    }
  });

  it("never writes the practice keyword into a share link", () => {
    const payload = buildPlayfairPayload({
      mode: "encrypt",
      stepId: "enc/p3",
      text: PLAYFAIR_PRACTICE.ciphertext,
      keyword: PLAYFAIR_KEYWORD,
      sectionId: null,
    });
    expect(payload.a).toBe("playfair");
    expect(payload.i).toBe(PLAYFAIR_PRACTICE.ciphertext);
    expect(payload.k).toBe(PLAYFAIR_KEYWORD);
    expect(JSON.stringify(payload)).not.toContain("BRIGHTEN");
    expect(JSON.stringify(payload)).not.toContain("?");
  });

  it("refuses a link whose keyword is not letters", () => {
    const result = applyPlayfairPayload({
      v: 1,
      a: "playfair",
      m: "e",
      s: "enc/start",
      i: "HELLO",
      f: "text",
      k: "PLAY-FAIR",
    });
    expect(result).toEqual({ ok: false, reason: "cannot-read" });
  });

  it("has two attack rows with the ids in the UI-SPEC table", () => {
    expect(PLAYFAIR_ATTACK_ROWS).toHaveLength(2);
    expect(PLAYFAIR_ATTACK_ROWS.map((row) => row.id)).toEqual([
      "quadgram-anneal",
      "pair-scoring",
    ]);
    expect(PLAYFAIR_ATTACK_MAP).toBe(PLAYFAIR_ATTACK_ROWS);
    expect(PLAYFAIR_ATTACK_ROWS[1]?.demo).toBe("live-below");
    expect(PLAYFAIR_ATTACK_ROWS[1]?.demoNote).not.toContain("does not run");
  });
});
