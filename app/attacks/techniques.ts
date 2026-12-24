// The attack index data (D-12, D-13). Every entry is derived from the attack maps of the open pages:
// nothing here names a technique or an algorithm by hand. A page counts only when the catalogue marks it
// available, so a planned page never appears as evidence. The caller passes the attack-map modules (read by
// import.meta.glob in app/ui/attacks/AttackIndex.tsx), so this file needs no build-tool types and runs in the engine project.
import type { CatalogueEntry } from "../catalogue/types";
import type { AttackCause, AttackMapRow, Feasibility } from "./types";

// The exports of one algorithm's attack-map module. Its row table is the export whose name ends in _ATTACK_MAP.
export type AttackMapModule = Record<string, unknown>;

// One row of the index, with the page it belongs to.
export interface AffectedRow {
  // The page's catalogue slug, which sets the link to /ciphers/<slug>.
  slug: string;
  // The page's catalogue name, the algorithm name on the index line.
  algorithm: string;
  row: AttackMapRow;
}

// One entry of the index: a technique and every row that uses it, in catalogue order.
export interface TechniqueEntry {
  id: string;
  // The technique name from the first row, the same on every row that shares the id.
  name: string;
  // The exploits text of the first row.
  exploits: string;
  rows: AffectedRow[];
}

export interface AttackIndex {
  // Rows with a practical, toy-only or misuse-only feasibility.
  main: TechniqueEntry[];
  // Rows with feasibility none-known. Shown in their own list, never in the main list (D-15).
  noPractical: TechniqueEntry[];
  // Distinct technique ids across both lists.
  techniqueCount: number;
  // Open pages that have at least one attack-map row.
  pageCount: number;
}

// A cause filter value, or "all" for every cause. "none-known" is not an option on the page.
export type CauseFilter = "all" | Exclude<AttackCause, "none-known">;
// A feasibility filter value, or "all" for every feasibility. "none-known" is not an option on the page.
export type FeasibilityFilter = "all" | Exclude<Feasibility, "none-known">;

// Matches the path of an attack-map module and captures its page folder, such as "caesar".
const MODULE_PATH = /\/([^/]+)\/attack-map\.ts$/;

// The row table of one module, or no rows when the module has no table.
function rowsOf(module: AttackMapModule): readonly AttackMapRow[] {
  for (const [name, value] of Object.entries(module)) {
    if (name.endsWith("_ATTACK_MAP") && Array.isArray(value)) {
      return value as readonly AttackMapRow[];
    }
  }
  return [];
}

// Builds the index from the attack-map modules (keyed by path) and the catalogue, in catalogue order.
export function attackIndexFrom(
  modules: Record<string, AttackMapModule>,
  entries: readonly CatalogueEntry[],
): AttackIndex {
  const rowsBySlug = new Map<string, readonly AttackMapRow[]>();
  for (const [path, module] of Object.entries(modules)) {
    const slug = MODULE_PATH.exec(path)?.[1];
    if (slug !== undefined) rowsBySlug.set(slug, rowsOf(module));
  }

  const main = new Map<string, TechniqueEntry>();
  const noPractical = new Map<string, TechniqueEntry>();
  const ids = new Set<string>();
  let pageCount = 0;

  for (const entry of entries) {
    if (!entry.available) continue;
    const rows = rowsBySlug.get(entry.slug) ?? [];
    if (rows.length === 0) continue;
    pageCount += 1;
    for (const row of rows) {
      const id = row.technique.id;
      ids.add(id);
      const target = row.feasibility === "none-known" ? noPractical : main;
      let technique = target.get(id);
      if (technique === undefined) {
        technique = {
          id,
          name: row.technique.name,
          exploits: row.exploits,
          rows: [],
        };
        target.set(id, technique);
      }
      technique.rows.push({ slug: entry.slug, algorithm: entry.name, row });
    }
  }

  return {
    main: [...main.values()],
    noPractical: [...noPractical.values()],
    techniqueCount: ids.size,
    pageCount,
  };
}

// The entries that still have a row after the filters. Each row is kept or dropped on its own cause and
// feasibility (C53), so an entry shows only the rows that match.
export function filterTechniques(
  techniques: readonly TechniqueEntry[],
  cause: CauseFilter,
  feasibility: FeasibilityFilter,
): TechniqueEntry[] {
  const out: TechniqueEntry[] = [];
  for (const technique of techniques) {
    const rows = technique.rows.filter(
      ({ row }) =>
        (cause === "all" || row.cause === cause) &&
        (feasibility === "all" || row.feasibility === feasibility),
    );
    if (rows.length > 0) out.push({ ...technique, rows });
  }
  return out;
}

// The number of distinct algorithms (pages) in an entry.
export function algorithmCount(technique: TechniqueEntry): number {
  return new Set(technique.rows.map((r) => r.slug)).size;
}
