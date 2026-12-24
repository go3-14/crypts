import { describe, expect, test } from "vitest";
import type { AttackMapRow } from "../../app/attacks/types";
import { VIGENERE_ATTACK_MAP } from "../../app/algorithms/vigenere/attack-map";
import { AES_ATTACK_MAP } from "../../app/algorithms/aes/attack-map";

const ALL_ROWS: readonly AttackMapRow[] = [
  ...VIGENERE_ATTACK_MAP,
  ...AES_ATTACK_MAP,
];

// The technique ids and names from UI spec Open Item 5 and plan 03-06, keyed by page and row id.
const EXPECTED_TECHNIQUE: Record<string, { id: string; name: string }> = {
  "vigenere/kasiski": { id: "kasiski", name: "Repeated sequences (Kasiski)" },
  "vigenere/ioc-by-length": {
    id: "ioc-by-length",
    name: "Index of coincidence by key length",
  },
  "vigenere/column-frequency": {
    id: "frequency-analysis",
    name: "Letter frequency analysis",
  },
  "vigenere/known-plaintext": {
    id: "known-plaintext",
    name: "Known plaintext",
  },
  "vigenere/brute-force": {
    id: "brute-force-keys",
    name: "Brute force over keys",
  },
  "vigenere/key-reuse": { id: "key-reuse", name: "Key reuse" },
  "aes/square-4": {
    id: "square-balanced-sums",
    name: "Square attack on balanced sums",
  },
  "aes/full-key": { id: "full-key-recovery", name: "Full key recovery" },
  "aes/timing-cache": { id: "table-timing", name: "Table-lookup timing" },
};

// The cause and feasibility each row had before this plan. Only the technique is new, so these
// must not change.
const EXPECTED_CAUSE_FEASIBILITY: Record<
  string,
  { cause: string; feasibility: string }
> = {
  "vigenere/kasiski": { cause: "algorithm", feasibility: "practical" },
  "vigenere/ioc-by-length": { cause: "algorithm", feasibility: "practical" },
  "vigenere/column-frequency": {
    cause: "algorithm",
    feasibility: "practical",
  },
  "vigenere/known-plaintext": { cause: "algorithm", feasibility: "practical" },
  "vigenere/brute-force": { cause: "parameters", feasibility: "toy-only" },
  "vigenere/key-reuse": { cause: "misuse", feasibility: "practical" },
  "aes/square-4": { cause: "parameters", feasibility: "toy-only" },
  "aes/full-key": { cause: "none-known", feasibility: "none-known" },
  "aes/timing-cache": { cause: "implementation", feasibility: "practical" },
};

function pageOf(row: AttackMapRow): "vigenere" | "aes" {
  return VIGENERE_ATTACK_MAP.includes(row) ? "vigenere" : "aes";
}

function keyOf(row: AttackMapRow): string {
  return `${pageOf(row)}/${row.id}`;
}

describe("attack-map technique objects", () => {
  test("every row on both pages carries a technique object with an id and a name", () => {
    expect(ALL_ROWS).toHaveLength(9);
    for (const row of ALL_ROWS) {
      expect(typeof row.technique, keyOf(row)).toBe("object");
      expect(row.technique.id.length, keyOf(row)).toBeGreaterThan(0);
      expect(row.technique.name.length, keyOf(row)).toBeGreaterThan(0);
    }
  });

  test("each technique id has exactly one name across both pages", () => {
    const namesById = new Map<string, Set<string>>();
    for (const row of ALL_ROWS) {
      const names = namesById.get(row.technique.id) ?? new Set<string>();
      names.add(row.technique.name);
      namesById.set(row.technique.id, names);
    }
    for (const [id, names] of namesById) {
      expect(names.size, id).toBe(1);
    }
  });

  test("the technique ids and names match UI spec Open Item 5", () => {
    expect(Object.keys(EXPECTED_TECHNIQUE)).toHaveLength(ALL_ROWS.length);
    for (const row of ALL_ROWS) {
      expect(row.technique, keyOf(row)).toEqual(EXPECTED_TECHNIQUE[keyOf(row)]);
    }
  });

  test("the cause and feasibility of the nine existing rows are unchanged", () => {
    for (const row of ALL_ROWS) {
      expect(
        { cause: row.cause, feasibility: row.feasibility },
        keyOf(row),
      ).toEqual(EXPECTED_CAUSE_FEASIBILITY[keyOf(row)]);
    }
  });

  test("the same technique can carry a different weakness on another page (C53)", () => {
    // Each row keeps its own cause and feasibility. A later page may differ, and the index shows
    // each page's own values, so nothing is merged here.
    const vigenere = VIGENERE_ATTACK_MAP.find(
      (row) => row.technique.id === "brute-force-keys",
    );
    expect(vigenere?.feasibility).toBe("toy-only");
  });

  test("a row without a technique does not type-check", () => {
    const withoutTechnique = {
      id: "no-technique",
      name: "Missing technique",
      needs: "",
      exploits: "",
      result: "",
      complexity: "",
      cause: "algorithm",
      causeNote: "",
      feasibility: "practical",
      feasibilityNote: "",
      demo: "text-only",
      demoNote: "",
      // @ts-expect-error the technique field is required on every attack-map row
    } satisfies AttackMapRow;
    expect(withoutTechnique.id).toBe("no-technique");
  });
});
