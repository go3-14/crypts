import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import {
  attackIndexFrom,
  filterTechniques,
  type AttackMapModule,
} from "../../app/attacks/techniques";
import type { AttackMapRow, AttackTechnique } from "../../app/attacks/types";
import type { CatalogueEntry } from "../../app/catalogue/types";
import catalogue from "../../app/catalogue/catalogue.json" with { type: "json" };
import { CAESAR_ATTACK_MAP } from "../../app/algorithms/caesar/attack-map";
import { AFFINE_ATTACK_MAP } from "../../app/algorithms/affine/attack-map";
import { ATBASH_ATTACK_MAP } from "../../app/algorithms/atbash/attack-map";
import { SUBSTITUTION_ATTACK_MAP } from "../../app/algorithms/substitution/attack-map";
import { VIGENERE_ATTACK_MAP } from "../../app/algorithms/vigenere/attack-map";
import { AES_ATTACK_MAP } from "../../app/algorithms/aes/attack-map";
import { AUTOKEY_ATTACK_MAP } from "../../app/algorithms/autokey/attack-map";
import { HILL_ATTACK_MAP } from "../../app/algorithms/hill/attack-map";
import { PLAYFAIR_ATTACK_MAP } from "../../app/algorithms/playfair/attack-map";
import { ENIGMA_ATTACK_MAP } from "../../app/algorithms/enigma/attack-map";
import { RAIL_FENCE_ATTACK_MAP } from "../../app/algorithms/rail-fence/attack-map";
import { COLUMNAR_ATTACK_MAP } from "../../app/algorithms/columnar-transposition/attack-map";
import { OTP_ATTACK_MAP } from "../../app/algorithms/one-time-pad/attack-map";
import { CHACHA_ATTACK_MAP } from "../../app/algorithms/chacha20/attack-map";
import { RC4_ATTACK_MAP } from "../../app/algorithms/rc4/attack-map";

// Fixtures: one row, with the values the index reads. Each test overrides only what it checks.
function row(
  id: string,
  technique: AttackTechnique,
  overrides: Partial<AttackMapRow> = {},
): AttackMapRow {
  return {
    id,
    name: `Row ${id}`,
    technique,
    needs: "",
    exploits: `Exploits of ${technique.name}`,
    result: "",
    complexity: "",
    cause: "algorithm",
    causeNote: "",
    feasibility: "practical",
    feasibilityNote: "",
    demo: "text-only",
    demoNote: "",
    ...overrides,
  };
}

function entry(slug: string, name: string, available: boolean): CatalogueEntry {
  return {
    slug,
    name,
    family: "Monoalphabetic",
    status: "broken",
    quantum: false,
    asOf: "2026-12-24",
    available,
  };
}

// Module keys are paths, as import.meta.glob gives them. The page slug is the folder name.
function modulePath(slug: string): string {
  return `../algorithms/${slug}/attack-map.ts`;
}

function moduleOf(
  slug: string,
  rows: readonly AttackMapRow[],
): AttackMapModule {
  return { [`${slug.toUpperCase()}_ATTACK_MAP`]: rows };
}

const FREQ: AttackTechnique = {
  id: "frequency-analysis",
  name: "Letter frequency analysis",
};
const BRUTE: AttackTechnique = {
  id: "brute-force-keys",
  name: "Brute force over keys",
};

// The real attack maps, in the order the catalogue lists the open pages.
const REAL_MAPS: Record<string, readonly AttackMapRow[]> = {
  caesar: CAESAR_ATTACK_MAP,
  affine: AFFINE_ATTACK_MAP,
  atbash: ATBASH_ATTACK_MAP,
  substitution: SUBSTITUTION_ATTACK_MAP,
  vigenere: VIGENERE_ATTACK_MAP,
  aes: AES_ATTACK_MAP,
  autokey: AUTOKEY_ATTACK_MAP,
  hill: HILL_ATTACK_MAP,
  playfair: PLAYFAIR_ATTACK_MAP,
  enigma: ENIGMA_ATTACK_MAP,
  "rail-fence": RAIL_FENCE_ATTACK_MAP,
  "columnar-transposition": COLUMNAR_ATTACK_MAP,
  "one-time-pad": OTP_ATTACK_MAP,
  chacha20: CHACHA_ATTACK_MAP,
  rc4: RC4_ATTACK_MAP,
};

function realModules(): Record<string, AttackMapModule> {
  const out: Record<string, AttackMapModule> = {};
  for (const [slug, rows] of Object.entries(REAL_MAPS)) {
    out[modulePath(slug)] = moduleOf(slug, rows);
  }
  return out;
}

const REAL_ENTRIES = catalogue as CatalogueEntry[];

describe("attack index from fixtures", () => {
  test("groups rows by technique id, takes the name from the first row, and keeps catalogue order", () => {
    const entries = [
      entry("caesar", "Caesar cipher", true),
      entry("affine", "Affine cipher", true),
    ];
    const index = attackIndexFrom(
      {
        [modulePath("caesar")]: moduleOf("caesar", [
          row("frequency", FREQ, { name: "Caesar frequency" }),
          row("brute", BRUTE),
        ]),
        [modulePath("affine")]: moduleOf("affine", [row("frequency", FREQ)]),
      },
      entries,
    );
    expect(index.main.map((t) => t.id)).toEqual([
      "frequency-analysis",
      "brute-force-keys",
    ]);
    expect(index.main[0]?.name).toBe("Letter frequency analysis");
    expect(index.main[0]?.rows.map((r) => r.algorithm)).toEqual([
      "Caesar cipher",
      "Affine cipher",
    ]);
    expect(index.noPractical).toEqual([]);
  });

  test("a page the catalogue marks unavailable never appears, even with an attack map", () => {
    const entries = [
      entry("caesar", "Caesar cipher", true),
      entry("enigma", "Enigma machine", false),
    ];
    const index = attackIndexFrom(
      {
        [modulePath("caesar")]: moduleOf("caesar", [row("brute", BRUTE)]),
        [modulePath("enigma")]: moduleOf("enigma", [
          row("planned", BRUTE, { id: "planned" }),
        ]),
      },
      entries,
    );
    const slugs = index.main.flatMap((t) => t.rows.map((r) => r.slug));
    expect(slugs).toEqual(["caesar"]);
    expect(index.pageCount).toBe(1);
  });

  test("a technique on two open pages lists both algorithms on one entry", () => {
    const entries = [
      entry("caesar", "Caesar cipher", true),
      entry("atbash", "Atbash cipher", true),
    ];
    const index = attackIndexFrom(
      {
        [modulePath("caesar")]: moduleOf("caesar", [row("brute", BRUTE)]),
        [modulePath("atbash")]: moduleOf("atbash", [row("brute", BRUTE)]),
      },
      entries,
    );
    expect(index.main).toHaveLength(1);
    expect(index.main[0]?.rows.map((r) => r.slug)).toEqual([
      "caesar",
      "atbash",
    ]);
    expect(index.techniqueCount).toBe(1);
    expect(index.pageCount).toBe(2);
  });

  test("rows with feasibility none-known go only to the separate list, and each row keeps its own cause and feasibility", () => {
    const entries = [
      entry("aes", "AES", true),
      entry("caesar", "Caesar cipher", true),
    ];
    const full: AttackTechnique = {
      id: "full-key-recovery",
      name: "Full key recovery",
    };
    const index = attackIndexFrom(
      {
        [modulePath("aes")]: moduleOf("aes", [
          row("full-key", full, {
            cause: "none-known",
            feasibility: "none-known",
          }),
          row(
            "timing",
            { id: "table-timing", name: "Table-lookup timing" },
            {
              cause: "implementation",
              feasibility: "practical",
            },
          ),
        ]),
        [modulePath("caesar")]: moduleOf("caesar", [
          row("brute", BRUTE, {
            cause: "parameters",
            feasibility: "practical",
          }),
        ]),
      },
      entries,
    );
    expect(index.noPractical.map((t) => t.id)).toEqual(["full-key-recovery"]);
    expect(index.main.map((t) => t.id)).toEqual([
      "table-timing",
      "brute-force-keys",
    ]);
    expect(index.main[0]?.rows[0]?.row.cause).toBe("implementation");
  });

  test("the cause and feasibility filters narrow the main list, and the separate list ignores the feasibility filter", () => {
    const entries = [
      entry("aes", "AES", true),
      entry("caesar", "Caesar cipher", true),
    ];
    const index = attackIndexFrom(
      {
        [modulePath("aes")]: moduleOf("aes", [
          row(
            "full-key",
            { id: "full-key-recovery", name: "Full key recovery" },
            {
              cause: "none-known",
              feasibility: "none-known",
            },
          ),
          row(
            "timing",
            { id: "table-timing", name: "Table-lookup timing" },
            {
              cause: "implementation",
              feasibility: "practical",
            },
          ),
        ]),
        [modulePath("caesar")]: moduleOf("caesar", [
          row("brute", BRUTE, { cause: "parameters", feasibility: "toy-only" }),
        ]),
      },
      entries,
    );
    expect(
      filterTechniques(index.main, "all", "practical").map((t) => t.id),
    ).toEqual(["table-timing"]);
    expect(
      filterTechniques(index.main, "parameters", "all").map((t) => t.id),
    ).toEqual(["brute-force-keys"]);
    expect(filterTechniques(index.main, "misuse", "all")).toEqual([]);
    // The separate list has the cause filter only: "Implementation" removes it, "All" keeps it.
    expect(
      filterTechniques(index.noPractical, "implementation", "all"),
    ).toEqual([]);
    expect(
      filterTechniques(index.noPractical, "all", "all").map((t) => t.id),
    ).toEqual(["full-key-recovery"]);
  });
});

describe("attack index from the real attack maps", () => {
  const index = attackIndexFrom(realModules(), REAL_ENTRIES);
  const allRows = [...index.main, ...index.noPractical].flatMap((t) =>
    t.rows.map((r) => ({ technique: t, ...r })),
  );

  test("the fifteen open pages with attack maps are counted, and no planned page is", () => {
    expect(index.pageCount).toBe(15);
    const slugs = new Set(allRows.map((r) => r.slug));
    expect([...slugs].sort()).toEqual(
      [
        "aes",
        "affine",
        "atbash",
        "autokey",
        "caesar",
        "columnar-transposition",
        "enigma",
        "chacha20",
        "hill",
        "one-time-pad",
        "playfair",
        "rail-fence",
        "rc4",
        "substitution",
        "vigenere",
      ].sort(),
    );
  });

  test("every row of every open page appears exactly once, in the main list or the separate list", () => {
    const expected = Object.values(REAL_MAPS).flat().length;
    expect(allRows).toHaveLength(expected);
    const seen = new Set<AttackMapRow>();
    for (const { row: mapRow } of allRows) {
      expect(seen.has(mapRow), mapRow.id).toBe(false);
      seen.add(mapRow);
    }
  });

  test("every row that shares a technique id gives the same technique name", () => {
    const names = new Map<string, Set<string>>();
    for (const { row: mapRow } of allRows) {
      const set = names.get(mapRow.technique.id) ?? new Set<string>();
      set.add(mapRow.technique.name);
      names.set(mapRow.technique.id, set);
    }
    for (const [id, set] of names) {
      expect(set.size, id).toBe(1);
    }
  });

  test("the AES, ChaCha20 and one-time pad full-key rows appear only in the separate list, and no AES row is in the main list", () => {
    expect(index.noPractical.map((t) => t.id)).toEqual(["full-key-recovery"]);
    expect(index.noPractical[0]?.rows.map((r) => r.row.id).sort()).toEqual([
      "every-pad",
      "full-key",
      "full-key",
    ]);
    const mainAes = index.main
      .flatMap((t) => t.rows)
      .filter((r) => r.slug === "aes");
    expect(mainAes.map((r) => r.row.id)).toEqual(["square-4", "timing-cache"]);
  });

  test("the index counts its distinct techniques", () => {
    const ids = new Set(allRows.map((r) => r.row.technique.id));
    expect(index.techniqueCount).toBe(ids.size);
  });

  test("the index module holds no hand list of technique ids", () => {
    const source = readFileSync(
      new URL("../../app/attacks/techniques.ts", import.meta.url),
      "utf8",
    );
    const ids = new Set(allRows.map((r) => r.row.technique.id));
    for (const id of ids) {
      expect(source.includes(`"${id}"`), id).toBe(false);
    }
  });
});
