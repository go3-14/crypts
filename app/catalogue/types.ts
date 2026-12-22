export const FAMILIES = [
  "Monoalphabetic",
  "Polyalphabetic",
  "Polygraphic and transposition",
  "Stream",
  "Block",
  "Modes",
  "Hashes, MACs and passwords",
  "Public key",
  "Signatures",
  "Post-quantum",
] as const;

export type Family = (typeof FAMILIES)[number];

export type Status = "secure" | "legacy" | "broken" | "topic";

export interface CatalogueEntry {
  slug: string;
  name: string;
  family: Family;
  status: Status;
  quantum: boolean;
  asOf: string;
  available: boolean;
  subtitle?: string;
}
