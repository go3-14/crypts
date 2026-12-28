// Open Item 21: the Enigma page claims a published full-machine vector only when one is committed with a source
// and settings, and the engine reproduces it. No such message is committed, so the page must say it claims none.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  aboutChecksText,
  NO_PUBLISHED_CLAIM,
  PUBLISHED_WORKED_MESSAGE,
} from "../../app/algorithms/enigma/checks";
import facts from "../../app/algorithms/enigma/facts.json";

describe("the published-vector claim (Open Item 21)", () => {
  it("the committed facts hold no published worked message", () => {
    expect(Object.keys(facts)).not.toContain("published");
    expect(PUBLISHED_WORKED_MESSAGE).toBeNull();
  });

  it("with no committed source, the About the checks text is the no-claim sentence exactly", () => {
    expect(aboutChecksText(PUBLISHED_WORKED_MESSAGE)).toBe(
      "The rotor wirings and reflector B come from a cited table, and the machine is checked by round-trip, stepping and no-self-map tests. No published full-machine test vector is claimed for this page.",
    );
    expect(aboutChecksText(PUBLISHED_WORKED_MESSAGE)).toContain(
      NO_PUBLISHED_CLAIM,
    );
  });

  it("with a committed source, the text names the source and the settings instead", () => {
    const text = aboutChecksText({
      source: "Test fixture, a worked example with a citable source",
      settings: "I II III / AAA / AAA / none",
    });
    expect(text).toContain(
      "Test fixture, a worked example with a citable source",
    );
    expect(text).toContain("I II III / AAA / AAA / none");
    expect(text).not.toContain(NO_PUBLISHED_CLAIM);
  });

  it("the page's copy source is the one file that holds the published claim", () => {
    const page = readFileSync(
      new URL("../../app/algorithms/enigma/page.tsx", import.meta.url),
      "utf8",
    );
    expect(page).toContain("aboutChecksText(PUBLISHED_WORKED_MESSAGE)");
  });
});
