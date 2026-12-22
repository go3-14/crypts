import catalogueData from "./catalogue.json";
import {
  FAMILIES,
  type CatalogueEntry,
  type Family,
  type Status,
} from "./types";

export { FAMILIES };
export type { CatalogueEntry, Family, Status };

export const ENTRIES: readonly CatalogueEntry[] =
  catalogueData as CatalogueEntry[];

export function findEntry(slug: string): CatalogueEntry | undefined {
  return ENTRIES.find((entry) => entry.slug === slug);
}

export function groupByFamily(
  entries: readonly CatalogueEntry[] = ENTRIES,
): { family: Family; entries: CatalogueEntry[] }[] {
  return FAMILIES.map((family) => ({
    family,
    entries: entries.filter((entry) => entry.family === family),
  })).filter((group) => group.entries.length > 0);
}

export function openCount(
  entries: readonly CatalogueEntry[] = ENTRIES,
): number {
  return entries.filter((entry) => entry.available).length;
}

export function summaryLine(
  entries: readonly CatalogueEntry[] = ENTRIES,
): string {
  const families = groupByFamily(entries).length;
  return `${entries.length} pages in ${families} families. ${openCount(entries)} open.`;
}

export function filterByStatus(
  entries: readonly CatalogueEntry[],
  filter: Status | "all",
): CatalogueEntry[] {
  if (filter === "all") return [...entries];
  return entries.filter((entry) => entry.status === filter);
}
