import { describe, expect, it } from "vitest";
import {
  ENTRIES,
  FAMILIES,
  filterByStatus,
  findEntry,
  groupByFamily,
  openCount,
  summaryLine,
} from "../../app/catalogue/catalogue";

const EXPECTED_COUNTS: [string, number][] = [
  ["Monoalphabetic", 4],
  ["Polyalphabetic", 3],
  ["Polygraphic and transposition", 4],
  ["Stream", 4],
  ["Block", 5],
  ["Modes", 4],
  ["Hashes, MACs and passwords", 7],
  ["Public key", 6],
  ["Signatures", 3],
  ["Post-quantum", 2],
];

const QUANTUM = [
  "diffie-hellman",
  "rsa",
  "elgamal",
  "ecc",
  "rsa-signatures",
  "dsa",
  "ecdsa",
];

const TOPIC = [
  "feistel-network",
  "toy-spn",
  "hash-constructions",
  "password-hashing",
  "primality-testing",
  "rsa-padding",
  "toy-lwe",
];

describe("catalogue data", () => {
  it("holds exactly 42 entries", () => {
    expect(ENTRIES).toHaveLength(42);
  });

  it("splits into the families in the stated order and counts", () => {
    expect(FAMILIES).toEqual(EXPECTED_COUNTS.map(([family]) => family));
    const counts = FAMILIES.map(
      (family) => ENTRIES.filter((entry) => entry.family === family).length,
    );
    expect(counts).toEqual(EXPECTED_COUNTS.map(([, count]) => count));
  });

  it("has unique slugs", () => {
    const slugs = ENTRIES.map((entry) => entry.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
  });

  it("uses only the four statuses", () => {
    const allowed = new Set(["secure", "legacy", "broken", "topic"]);
    for (const entry of ENTRIES) {
      expect(allowed.has(entry.status)).toBe(true);
    }
  });

  it("dates every entry 2026-12-23", () => {
    for (const entry of ENTRIES) {
      expect(entry.asOf).toBe("2026-12-23");
    }
  });

  it("marks exactly fifteen entries available, RC4, ChaCha20, the one-time pad, the Caesar, Atbash, affine, substitution, Vigenere, Autokey, Enigma, Hill, Playfair, rail fence and columnar ciphers and AES", () => {
    const available = ENTRIES.filter((entry) => entry.available);
    expect(available.map((entry) => entry.slug).sort()).toEqual([
      "aes",
      "affine",
      "atbash",
      "autokey",
      "caesar",
      "chacha20",
      "columnar-transposition",
      "enigma",
      "hill",
      "one-time-pad",
      "playfair",
      "rail-fence",
      "rc4",
      "substitution",
      "vigenere",
    ]);
    expect(findEntry("atbash")?.subtitle).toBe(
      "Each letter is replaced by its mirror in the alphabet: A becomes Z, B becomes Y.",
    );
    expect(findEntry("vigenere")?.subtitle).toBeTruthy();
    expect(findEntry("aes")?.subtitle).toBe(
      "A block cipher for one 16-byte block at a time, with 128, 192 or 256-bit keys.",
    );
  });

  it("flags exactly the quantum-vulnerable entries", () => {
    const flagged = ENTRIES.filter((entry) => entry.quantum).map(
      (entry) => entry.slug,
    );
    expect(flagged.sort()).toEqual([...QUANTUM].sort());
  });

  it("marks exactly the seven topic entries", () => {
    const topics = ENTRIES.filter((entry) => entry.status === "topic").map(
      (entry) => entry.slug,
    );
    expect(topics.sort()).toEqual([...TOPIC].sort());
  });
});

describe("catalogue accessors", () => {
  it("findEntry matches an exact slug only", () => {
    expect(findEntry("vigenere")?.name).toBe("Vigenère cipher");
    expect(findEntry("Vigenere")).toBeUndefined();
    expect(findEntry("")).toBeUndefined();
  });

  it("summaryLine reads 42 pages in 10 families with 15 open", () => {
    expect(summaryLine()).toBe("42 pages in 10 families. 15 open.");
    expect(openCount()).toBe(15);
  });

  it("filterByStatus returns the topic entries", () => {
    expect(filterByStatus(ENTRIES, "topic")).toHaveLength(7);
    expect(filterByStatus(ENTRIES, "all")).toHaveLength(42);
  });

  it("filterByStatus returns no entries when nothing matches", () => {
    const onlyVigenere = ENTRIES.filter((entry) => entry.slug === "vigenere");
    expect(filterByStatus(onlyVigenere, "secure")).toHaveLength(0);
  });

  it("groupByFamily keeps every family in order and omits none", () => {
    const groups = groupByFamily();
    expect(groups.map((group) => group.family)).toEqual([...FAMILIES]);
    const total = groups.reduce((sum, group) => sum + group.entries.length, 0);
    expect(total).toBe(42);
  });

  it("groupByFamily omits families with no entries after filtering", () => {
    const groups = groupByFamily(filterByStatus(ENTRIES, "topic"));
    expect(groups.map((group) => group.family)).toEqual([
      "Block",
      "Hashes, MACs and passwords",
      "Public key",
      "Post-quantum",
    ]);
  });

  it("summaryLine counts families present in the given list", () => {
    const topics = filterByStatus(ENTRIES, "topic");
    expect(summaryLine(topics)).toBe("7 pages in 4 families. 0 open.");
  });
});
