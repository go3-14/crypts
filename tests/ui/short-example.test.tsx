// The too-short example and the search comparison block (plan 03-27, UI-SPEC "Your key and the search result",
// Choice C44). The example is reached through the example select. The block is drawn only for a finished run that
// scored the key used, and it is absent after a stop, after a change of key and in the absence of a key used.
import { expect, test } from "vitest";
import { page } from "vitest/browser";
import { render } from "vitest-browser-react";
import { MemoryRouter } from "react-router";
import SubstitutionPage from "../../app/algorithms/substitution/page";
import { EXAMPLES } from "../../app/algorithms/substitution/examples";
import {
  SHORT_EXAMPLE_CIPHERTEXT,
  SHORT_EXAMPLE_KEY,
  SHORT_EXAMPLE_TEXT,
} from "../../app/algorithms/substitution/short-example";
import { ResultsPanel } from "../../app/algorithms/substitution/ui/ResultsPanel";
import {
  idleRun,
  type SearchRun,
} from "../../app/algorithms/substitution/searchRun";
import { swapCipherLetters } from "../../app/engine/substitution-search";

// A key that differs from the true key on letters that occur in the sentence (the cipher letters at plain
// positions 0 and 7, which are A and H). It is a fixed test key; no score is taken from it.
const DIFFERENT_KEY = swapCipherLetters(
  SHORT_EXAMPLE_KEY,
  SHORT_EXAMPLE_KEY.charAt(7),
  SHORT_EXAMPLE_KEY.charAt(0),
);

// A finished run. The scores are placeholders for the copy; the engine test is the only check of real scores.
function finishedRun(
  bestKey: string,
  bestScore: number,
  compareKey: string | null,
  compareScore: number | null,
): SearchRun {
  return {
    ...idleRun("finished", SHORT_EXAMPLE_CIPHERTEXT),
    jobId: 1,
    requestedRestarts: 20,
    restarts: [],
    finished: {
      bestCandidate: { key: bestKey, score: bestScore, restart: 1 },
      restarts: 20,
      totalLetters: SHORT_EXAMPLE_TEXT.replace(/[^A-Za-z]/g, "").length,
      scoredLetters: SHORT_EXAMPLE_TEXT.replace(/[^A-Za-z]/g, "").length,
      truncated: false,
      compareKey,
      compareScore,
    },
  };
}

function resultsPanel(run: SearchRun, keyUsed: string | null) {
  return (
    <ResultsPanel
      run={run}
      breakText={SHORT_EXAMPLE_CIPHERTEXT}
      letterCount={40}
      keyUsed={keyUsed}
      practiceKey={null}
      onUseKey={() => undefined}
    />
  );
}

function comparisonKind(): string | null {
  return (
    document
      .querySelector(".search-results__comparison")
      ?.getAttribute("data-kind") ?? null
  );
}

test("the example list has a too-short example of 40 letters with the sentence and its key", () => {
  const example = EXAMPLES.find((item) => item.id === "too-short");
  expect(example?.label).toBe("Too-short example, 40 letters");
  expect(example?.plaintext).toBe(SHORT_EXAMPLE_TEXT);
  expect(example?.key).toBe(SHORT_EXAMPLE_KEY);
  expect(example?.breakSource).toBe("input");
  expect(example?.sourceCopy).toContain("one sentence from Chapter 56");
});

test("choosing the too-short example loads its sentence and key, and breaks its ciphertext from the input", async () => {
  await render(
    <MemoryRouter initialEntries={["/ciphers/substitution"]}>
      <SubstitutionPage />
    </MemoryRouter>,
  );
  await page.getByRole("combobox", { name: "Example" }).click();
  await page
    .getByRole("option", { name: "Too-short example, 40 letters" })
    .click();
  const plaintext = document.getElementById("text-input");
  expect((plaintext as HTMLTextAreaElement).value).toBe(SHORT_EXAMPLE_TEXT);
  const keyField = document.querySelector<HTMLTextAreaElement>(
    "textarea.substitution-key__field",
  );
  expect(keyField?.value).toBe(SHORT_EXAMPLE_KEY);
  const source = document.querySelector('[data-testid="example-source"]');
  expect(source?.textContent).toContain("one sentence from Chapter 56");
  expect(source?.textContent).not.toContain(SHORT_EXAMPLE_KEY);
  // The break now reads the ciphertext from the input, which is the sentence under the true key.
  await expect
    .element(
      page.getByRole("button", {
        name: "Ciphertext from the input",
        exact: true,
      }),
    )
    .toHaveAttribute("aria-pressed", "true");
  expect(document.body.textContent ?? "").toContain(SHORT_EXAMPLE_CIPHERTEXT);
});

test("the block shows the found-your-key copy, with the absent-letters note when the keys differ only there", async () => {
  await render(
    resultsPanel(
      finishedRun(SHORT_EXAMPLE_KEY, 1, SHORT_EXAMPLE_KEY, 1),
      SHORT_EXAMPLE_KEY,
    ),
  );
  expect(comparisonKind()).toBe("found-key-used");
  expect(document.body.textContent ?? "").toContain(
    "The search found your key.",
  );
});

test("the block shows the wrong-key-higher copy when the best key scores higher", async () => {
  await render(
    resultsPanel(
      finishedRun(DIFFERENT_KEY, 3, SHORT_EXAMPLE_KEY, 1.5),
      SHORT_EXAMPLE_KEY,
    ),
  );
  expect(comparisonKind()).toBe("wrong-key-higher");
  const text =
    document.querySelector(".search-results__comparison")?.textContent ?? "";
  expect(text).toContain("Your key and the search result");
  expect(text).toContain(
    "The search found a key that scores 3.0. Your key scores 1.5.",
  );
  expect(text).toContain(
    "so more restarts cannot fix this. Try a longer text.",
  );
});

test("the block shows the different-not-higher copy when the best key scores no higher", async () => {
  await render(
    resultsPanel(
      finishedRun(DIFFERENT_KEY, 1, SHORT_EXAMPLE_KEY, 1.5),
      SHORT_EXAMPLE_KEY,
    ),
  );
  expect(comparisonKind()).toBe("different-not-higher");
  expect(
    document.querySelector(".search-results__comparison")?.textContent ?? "",
  ).toContain("24 of 26 letters match your key.");
});

test("no block without a key used, for a stopped run, or when the compare key is not the key used", async () => {
  await render(
    resultsPanel(finishedRun(DIFFERENT_KEY, 3, SHORT_EXAMPLE_KEY, 1.5), null),
  );
  expect(comparisonKind()).toBeNull();
});

test("no block while the run is stopped, even when the run had a compare score", async () => {
  const stopped: SearchRun = {
    ...finishedRun(DIFFERENT_KEY, 3, SHORT_EXAMPLE_KEY, 1.5),
    status: "stopped",
    reason: "Stop was pressed",
  };
  await render(resultsPanel(stopped, SHORT_EXAMPLE_KEY));
  expect(comparisonKind()).toBeNull();
});

test("no block when the key used has changed since the run scored it", async () => {
  await render(
    resultsPanel(
      finishedRun(DIFFERENT_KEY, 3, DIFFERENT_KEY, 1.5),
      SHORT_EXAMPLE_KEY,
    ),
  );
  expect(comparisonKind()).toBeNull();
});
