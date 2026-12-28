// The "About the checks" sentence (Open Item 21). The page claims a published full-machine vector only when a
// worked message with known settings and a citable source is committed here. None is committed, so the page
// says it claims none, and tests/engine/enigma-published.test.ts checks that.
export const NO_PUBLISHED_CLAIM =
  "No published full-machine test vector is claimed for this page.";

export interface PublishedWorkedMessage {
  // The citable source: the title, its citation.
  source: string;
  // The settings of the worked message, in the k form text.
  settings: string;
}

// The committed published message. Null until a source is found and reproduced by the engine.
export const PUBLISHED_WORKED_MESSAGE: PublishedWorkedMessage | null = null;

const CHECKS_INTRO =
  "The rotor wirings and reflector B come from a cited table, and the machine is checked by round-trip, stepping and no-self-map tests.";

export function aboutChecksText(
  published: PublishedWorkedMessage | null,
): string {
  if (published === null) return `${CHECKS_INTRO} ${NO_PUBLISHED_CLAIM}`;
  return `${CHECKS_INTRO} The engine reproduces the worked message from ${published.source}, with settings ${published.settings}.`;
}
