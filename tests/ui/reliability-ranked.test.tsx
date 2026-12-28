import { expect, test, vi } from "vitest";
import { page } from "vitest/browser";
import { render } from "vitest-browser-react";
import {
  knownPlaintext,
  type KnownPlaintextResult,
} from "../../app/algorithms/vigenere/attacks/knownPlaintext";
import { reliabilityFor } from "../../app/algorithms/vigenere/attacks/reliability";
import { VIGENERE_RELIABILITY_LIMITS } from "../../app/algorithms/vigenere/attack-map";
import { ReliabilityHint } from "../../app/algorithms/vigenere/ui/ReliabilityHint";
import {
  RankedTable,
  type RankedCandidate,
  type RankedTableCopy,
} from "../../app/ui/attacks/RankedTable";
import { KnownPlaintextView } from "../../app/algorithms/vigenere/ui/KnownPlaintextView";

const LIMITS = VIGENERE_RELIABILITY_LIMITS;
// The same wording the Vigenere page passes to the shared table.
const RANKED_COPY: RankedTableCopy = {
  keyColumn: "Key candidate",
  matchedLabel: "Matches the key you used",
  noMatchText: (closestRank, closestCorrect, keyLength) =>
    `None of these is the key you used. Closest: rank ${closestRank}, with ${closestCorrect} of ${keyLength} letters correct.`,
};

// Runs a generator attack to its return value, as the worker does.
function runToEnd(
  gen: Generator<unknown, KnownPlaintextResult, void>,
): KnownPlaintextResult {
  let step = gen.next();
  while (!step.done) step = gen.next();
  return step.value;
}

const CANDIDATES: RankedCandidate[] = [
  {
    rank: 1,
    key: "CIPHER",
    score: -2.1,
    preview: "ATTACKATDAWNATTACKATDAWNATTAC",
  },
  {
    rank: 2,
    key: "CIPHERCIPHERCIFHER",
    score: -2.141,
    preview: "ATTACKATDAWNATTACKATDAWNATTAC",
  },
  {
    rank: 3,
    key: "CIPHERX",
    score: -2.3,
    preview: "QWERTYQWERTYQWERTYQWERTYQWERTY",
  },
];

// The often-fails reading for the 31-letter example: the letter count, the reason and the 12-letter rule.
const OFTEN_FAILS_31 =
  "This text has 31 letters, too few for the letter patterns to show. Even 12-letter keys fail more than half the time at this length, and longer keys are harder. Try a longer text.";

test("ReliabilityHint quotes the tabulated cell for 300 letters and key length 6", async () => {
  await render(
    <ReliabilityHint
      reliability={reliabilityFor(300, 6)}
      letterCount={300}
      limits={LIMITS}
    />,
  );
  await expect
    .element(
      page.getByText(
        "In our tests, texts of 300 letters with a 6-letter key were fully recovered in 198 of 200 runs. The key length here is estimated from the text, so this rate only applies if the estimate is right.",
        { exact: false },
      ),
    )
    .toBeVisible();
  await expect.element(page.getByText("Usually works.")).toBeVisible();
});

test("ReliabilityHint for key length 9 names the next longer measured length, 10", async () => {
  await render(
    <ReliabilityHint
      reliability={reliabilityFor(300, 9)}
      letterCount={300}
      limits={LIMITS}
    />,
  );
  await expect
    .element(
      page.getByText(
        "The table has no column for 9, so the next longer measured length, 10, is used.",
        { exact: false },
      ),
    )
    .toBeVisible();
  expect(document.body.textContent).not.toContain("nearest");
});

test("ReliabilityHint for key length 11 names the next longer measured length, 12", async () => {
  await render(
    <ReliabilityHint
      reliability={reliabilityFor(300, 11)}
      letterCount={300}
      limits={LIMITS}
    />,
  );
  await expect
    .element(
      page.getByText(
        "The table has no column for 11, so the next longer measured length, 12, is used.",
        { exact: false },
      ),
    )
    .toBeVisible();
  expect(document.body.textContent).not.toContain("nearest");
});

test("ReliabilityHint for key length 13 says not measured and gives no rate", async () => {
  await render(
    <ReliabilityHint
      reliability={reliabilityFor(300, 13)}
      letterCount={300}
      limits={LIMITS}
    />,
  );
  await expect
    .element(
      page.getByText(
        "Key lengths above 12 were not measured, so there is no success rate to show.",
        { exact: false },
      ),
    )
    .toBeVisible();
  expect(document.body.textContent).not.toContain("of 200");
});

test("ReliabilityHint for 31 letters at key length 3 reads often fails with the tabulated rate", async () => {
  await render(
    <ReliabilityHint
      reliability={reliabilityFor(31, 3)}
      letterCount={31}
      limits={LIMITS}
    />,
  );
  await expect.element(page.getByText("Often fails.")).toBeVisible();
  await expect
    .element(page.getByText(OFTEN_FAILS_31, { exact: false }))
    .toBeVisible();
  expect(document.body.textContent).not.toContain("of 200");
});

test("ReliabilityHint for the 31 letter example at key length 13 reads often fails with no percentage", async () => {
  await render(
    <ReliabilityHint
      reliability={reliabilityFor(31, 13)}
      letterCount={31}
      limits={LIMITS}
    />,
  );
  await expect.element(page.getByText("Often fails.")).toBeVisible();
  await expect
    .element(page.getByText(OFTEN_FAILS_31, { exact: false }))
    .toBeVisible();
  expect(document.body.textContent).not.toContain("%");
});

test("ReliabilityHint for a text shorter than 31 letters says it was not measured", async () => {
  await render(
    <ReliabilityHint
      reliability={reliabilityFor(20, 3)}
      letterCount={20}
      limits={LIMITS}
    />,
  );
  await expect
    .element(
      page.getByText(
        "Texts shorter than 31 letters were not measured, so there is no success rate to show.",
        { exact: false },
      ),
    )
    .toBeVisible();
  await expect.element(page.getByText("Not measured.")).toBeVisible();
});

test("RankedTable shows the gap between rank 1 and rank 2", async () => {
  await render(
    <RankedTable
      candidates={CANDIDATES}
      matchedRank={null}
      closestRank={null}
      closestCorrect={null}
      keyLength={6}
      copy={RANKED_COPY}
      onUseKey={() => {}}
    />,
  );
  await expect
    .element(page.getByText("Gap between rank 1 and rank 2: 0.041."))
    .toBeVisible();
  await expect.element(page.getByText("Top", { exact: true })).toBeVisible();
});

test("Use this key passes the row's key to onUseKey", async () => {
  const onUseKey = vi.fn();
  await render(
    <RankedTable
      candidates={CANDIDATES}
      matchedRank={null}
      closestRank={null}
      closestCorrect={null}
      keyLength={6}
      copy={RANKED_COPY}
      onUseKey={onUseKey}
    />,
  );
  await page.getByRole("button", { name: "Use this key" }).nth(1).click();
  expect(onUseKey).toHaveBeenCalledTimes(1);
  expect(onUseKey).toHaveBeenCalledWith("CIPHERCIPHERCIFHER");
});

test("a matching candidate is labelled Matches the key you used", async () => {
  await render(
    <RankedTable
      candidates={CANDIDATES}
      matchedRank={1}
      closestRank={null}
      closestCorrect={null}
      keyLength={6}
      copy={RANKED_COPY}
      onUseKey={() => {}}
    />,
  );
  await expect
    .element(page.getByText("Matches the key you used"))
    .toBeVisible();
  expect(document.body.textContent).not.toContain("None of these");
});

test("when no candidate matches, the closest rank and its letters are shown", async () => {
  await render(
    <RankedTable
      candidates={CANDIDATES}
      matchedRank={null}
      closestRank={2}
      closestCorrect={4}
      keyLength={6}
      copy={RANKED_COPY}
      onUseKey={() => {}}
    />,
  );
  await expect
    .element(
      page.getByText(
        "None of these is the key you used. Closest: rank 2, with 4 of 6 letters correct.",
      ),
    )
    .toBeVisible();
});

test("KnownPlaintextView covers key positions 1, 2 and 3 and shows ? for the rest", async () => {
  const result = runToEnd(
    knownPlaintext({
      ciphertext: "LXFOPVEFRNHR",
      known: "ATT",
      start: 1,
      keyLength: 5,
    }),
  );
  await render(<KnownPlaintextView result={result} />);
  await expect
    .element(
      page.getByText("Covers key positions 1, 2, 3 of 5.", { exact: false }),
    )
    .toBeVisible();
  const cells = Array.from(
    document.querySelectorAll(".known-plaintext__cell"),
  ).map((cell) => cell.textContent?.trim());
  expect(cells).toEqual(["L", "E", "M", "?", "?"]);
  expect(document.body.textContent).not.toContain(
    "Recovered from the known text",
  );
});

test("KnownPlaintextView marks a complete key as recovered", async () => {
  const result = runToEnd(
    knownPlaintext({
      ciphertext: "LXFOPVEFRNHR",
      known: "ATTACKATDAWN",
      start: 1,
      keyLength: 5,
    }),
  );
  await render(<KnownPlaintextView result={result} />);
  await expect
    .element(
      page.getByText(
        "Recovered from the known text you supplied. Check the preview: it should read as the plaintext.",
      ),
    )
    .toBeVisible();
});

// Twenty-six candidates, one per letter of the Caesar range, best first.
const TWENTY_SIX: RankedCandidate[] = Array.from(
  { length: 26 },
  (_, index) => ({
    rank: index + 1,
    key: `KEY${index + 1}`,
    score: -100 - index,
    preview: "ATTACKATDAWN",
  }),
);

test("RankedTable with no new prop shows ten rows, the Phase 2 explanation and literal markup in the preview", async () => {
  // The first row is shown, so a markup-like preview there must render as text.
  const markupCandidates: RankedCandidate[] = TWENTY_SIX.slice(0, 12).map(
    (candidate, index) =>
      index === 0 ? { ...candidate, preview: "<b>ATT</b>" } : candidate,
  );
  await render(
    <RankedTable
      candidates={markupCandidates}
      matchedRank={null}
      closestRank={null}
      closestCorrect={null}
      keyLength={6}
      copy={RANKED_COPY}
      onUseKey={() => {}}
    />,
  );
  expect(document.querySelectorAll(".ranked-table tbody tr").length).toBe(10);
  await expect
    .element(
      page.getByText(
        "Average log-probability of each letter pair in the decrypted text.",
        { exact: false },
      ),
    )
    .toBeVisible();
  expect(document.querySelector(".ranked-table b")).toBeNull();
  await expect.element(page.getByText("<b>ATT</b>")).toBeVisible();
});

test("limit 26 shows all 26 rows", async () => {
  await render(
    <RankedTable
      candidates={TWENTY_SIX}
      matchedRank={null}
      closestRank={null}
      closestCorrect={null}
      keyLength={6}
      copy={RANKED_COPY}
      onUseKey={() => {}}
      limit={26}
    />,
  );
  expect(document.querySelectorAll(".ranked-table tbody tr").length).toBe(26);
});

test("direction lower puts the smallest score in the Top row", async () => {
  const lowerCandidates: RankedCandidate[] = [
    { rank: 1, key: "ALPHA", score: 5, preview: "AAAA" },
    { rank: 2, key: "BETA", score: 3, preview: "BBBB" },
    { rank: 3, key: "GAMMA", score: 4, preview: "CCCC" },
  ];
  await render(
    <RankedTable
      candidates={lowerCandidates}
      matchedRank={null}
      closestRank={null}
      closestCorrect={null}
      keyLength={6}
      copy={RANKED_COPY}
      onUseKey={() => {}}
      direction="lower"
    />,
  );
  const topRow = document
    .querySelector(".ranked-table__label--top")
    ?.closest("tr");
  expect(topRow?.textContent).toContain("BETA");
  await expect
    .element(
      page.getByText("Gap between rank 2 and rank 3: 1.000.", { exact: true }),
    )
    .toBeVisible();
});

test("sourceColumn adds a Restart column with each row's value", async () => {
  await render(
    <RankedTable
      candidates={CANDIDATES}
      matchedRank={null}
      closestRank={null}
      closestCorrect={null}
      keyLength={6}
      copy={RANKED_COPY}
      onUseKey={() => {}}
      sourceColumn={{
        label: "Restart",
        value: (candidate) => `Run ${candidate.rank}`,
      }}
    />,
  );
  await expect
    .element(page.getByRole("columnheader", { name: "Restart", exact: true }))
    .toBeVisible();
  await expect.element(page.getByText("Run 2", { exact: true })).toBeVisible();
});

test("practiceKeyRow marks its row only when revealed is true", async () => {
  await render(
    <RankedTable
      candidates={CANDIDATES}
      matchedRank={null}
      closestRank={null}
      closestCorrect={null}
      keyLength={6}
      copy={RANKED_COPY}
      onUseKey={() => {}}
      practiceKeyRow={{ rank: 2, revealed: true }}
    />,
  );
  await expect
    .element(page.getByText("Matches the practice key", { exact: true }))
    .toBeVisible();
});

test("practiceKeyRow marks nothing while revealed is false", async () => {
  await render(
    <RankedTable
      candidates={CANDIDATES}
      matchedRank={null}
      closestRank={null}
      closestCorrect={null}
      keyLength={6}
      copy={RANKED_COPY}
      onUseKey={() => {}}
      practiceKeyRow={{ rank: 2, revealed: false }}
    />,
  );
  await expect
    .element(page.getByText("Matches the practice key", { exact: true }))
    .not.toBeInTheDocument();
});

test("scoreNote replaces the explanation text and nothing else", async () => {
  await render(
    <RankedTable
      candidates={CANDIDATES}
      matchedRank={null}
      closestRank={null}
      closestCorrect={null}
      keyLength={6}
      copy={RANKED_COPY}
      onUseKey={() => {}}
      scoreNote="Chi-squared: lower is closer to the English shape."
    />,
  );
  await expect
    .element(
      page.getByText("Chi-squared: lower is closer to the English shape.", {
        exact: true,
      }),
    )
    .toBeVisible();
  expect(document.body.textContent).not.toContain("Average log-probability");
  await expect
    .element(
      page.getByText("The ranking uses only the ciphertext.", { exact: false }),
    )
    .toBeVisible();
});

test("without onUseKey the table has no action column and no Use this key button", async () => {
  await render(
    <RankedTable
      candidates={CANDIDATES}
      matchedRank={null}
      closestRank={null}
      closestCorrect={null}
      keyLength={6}
      copy={RANKED_COPY}
    />,
  );
  const heads = Array.from(document.querySelectorAll("thead th")).map((th) =>
    th.textContent?.trim(),
  );
  expect(heads).toEqual(["Rank", "Key candidate", "Score", "Preview"]);
  expect(document.querySelectorAll(".ranked-table__cell--action").length).toBe(
    0,
  );
  expect(
    Array.from(document.querySelectorAll("button")).some(
      (button) => button.textContent?.trim() === "Use this key",
    ),
  ).toBe(false);
});
