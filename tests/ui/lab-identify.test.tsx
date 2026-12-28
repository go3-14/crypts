// The "Which cipher is this?" section (plan 04-45, UI-SPEC section 7): the header, the too-short line, the
// measurement table and its caption, the show button and its status line, the ranking (the open places, the closed
// part, and each tie card's evidence), the guess result, the accuracy line, the view links, and the states for an
// empty text, an over-long text and a changed text.
import { expect, test, vi } from "vitest";
import { page } from "vitest/browser";
import { render } from "vitest-browser-react";
import { IdentifyPanel } from "../../app/lab/identify/IdentifyPanel";
import { RankingList } from "../../app/lab/identify/RankingList";
import {
  rankedEntries,
  findTie,
  type ConfusionFile,
} from "../../app/lab/identify/report";
import type { Candidate, FamilyName } from "../../app/lab/identify/rank";
import { FAMILY_LABEL } from "../../app/lab/identify/measureInfo";
import { STATISTIC_NAMES } from "../../app/lab/identify/statistics";
import { ANALYSIS_CHAR_LIMIT } from "../../app/engine/limits";
import { encrypt, lettersOf } from "../../app/engine/vigenere";
import { autokeyEncrypt } from "../../app/engine/autokey";
import { playfairEncrypt } from "../../app/engine/playfair";

// A deterministic letter stream (no Math.random).
function letters(count: number, seed: number): string {
  let state = seed;
  let out = "";
  for (let i = 0; i < count; i++) {
    state = (state * 1103515245 + 12345) % 2147483648;
    out += String.fromCharCode(65 + ((state >> 16) % 26));
  }
  return out;
}

// Pride and Prejudice (eBook 1342), the same excerpt the engine tests use. Its ciphertexts below are the texts the
// ranking was checked on: a Vigenere text of 300 letters ranks Vigenere first, an Autokey text of 300 letters is the
// fixed Autokey and Enigma tie with Autokey first, and a Playfair text of 1000 letters ranks Playfair first.
const PASSAGE = `It is a truth universally acknowledged, that a single man in possession of a good fortune, must be in want of a wife. However little known the feelings or views of such a man may be on his first entering a neighbourhood, this truth is so well fixed in the minds of the surrounding families, that he is considered the rightful property of some one or other of their daughters. "My dear Mr. Bennet," said his lady to him one day, "have you heard that Netherfield Park is let at last?" Mr. Bennet replied that he had not. "But it is," returned she; "for Mrs. Long has just been here, and she told me all about it." Mr. Bennet made no answer. "Do not you want to know who has taken it?" cried his wife, impatiently. "You want to tell me, and I have no objection to hearing it." This was invitation enough. "Why, my dear, you must know, Mrs. Long says that Netherfield is taken by a young man of large fortune from the north of England; that he came down on Monday in a chaise and four to see the place, and was so much delighted with it that he agreed with Mr. Morris immediately; that he is to take possession before Michaelmas, and some of his servants are to be in the house by the end of next week." "What is his name?" "Bingley." "Is he married or single?" "Oh, single, my dear, to be sure! A single man of large fortune; four or five thousand a year. What a fine thing for our girls!" "How so? how can it affect them?"`;
const PASSAGE_LETTERS = lettersOf(PASSAGE);
const VIGENERE_300 = lettersOf(encrypt(PASSAGE, "LEMON")).slice(0, 300);
const AUTOKEY_300 = lettersOf(autokeyEncrypt(PASSAGE, "QUEEN")).slice(0, 300);
const PLAYFAIR_1000 = lettersOf(
  playfairEncrypt(PASSAGE_LETTERS, "MONARCHY"),
).slice(0, 1000);

// The rank of the open part's first families and the closed part, read from the page.
function openList(): HTMLOListElement | null {
  return document.querySelector<HTMLOListElement>("ol.ident-ranking");
}

function closedList(): HTMLOListElement | null {
  return document.querySelector<HTMLOListElement>("ol.ident-ranking--closed");
}

async function showRanking() {
  await page
    .getByRole("button", { name: "Show the ranking", exact: true })
    .click();
}

async function chooseGuess(label: string) {
  await page.getByRole("combobox", { name: "Your guess (optional)" }).click();
  await page.getByRole("option", { name: label, exact: true }).click();
}

test.beforeEach(async () => {
  await page.viewport(1280, 900);
});

test("the header and the lead read as the contract says", async () => {
  await render(<IdentifyPanel text={letters(300, 1)} onOpenView={() => {}} />);
  await expect
    .element(
      page.getByRole("heading", { name: "Which cipher is this?", level: 2 }),
    )
    .toBeVisible();
  await expect
    .element(
      page.getByText("The tool measures your text first.", { exact: false }),
    )
    .toBeVisible();
  expect(document.getElementById("which-cipher")).not.toBeNull();
});

test("150 letters: the too-short line names the count, and no button or ranking is shown", async () => {
  await render(<IdentifyPanel text={letters(150, 2)} onOpenView={() => {}} />);
  await expect
    .element(
      page.getByText("Too short to say. Your text has 150 letters.", {
        exact: false,
      }),
    )
    .toBeVisible();
  expect(
    page.getByRole("button", { name: "Show the ranking" }).query(),
  ).toBeNull();
});

test("non-letters are not counted, so the count is the letters alone", async () => {
  await render(
    <IdentifyPanel
      text={"Hello, world! 12 ... " + letters(140, 3) + " ok?"}
      onOpenView={() => {}}
    />,
  );
  await expect
    .element(page.getByText("Your text has 152 letters.", { exact: false }))
    .toBeVisible();
});

test("the measurement table has its four headers and nine rows", async () => {
  await render(<IdentifyPanel text={letters(300, 4)} onOpenView={() => {}} />);
  const headers = Array.from(
    document.querySelectorAll("table.ident-table thead th"),
    (th) => th.textContent?.trim(),
  );
  expect(headers).toEqual([
    "Measurement",
    "Your text",
    "What it measures",
    "Lab view",
  ]);
  const rows = document.querySelectorAll("table.ident-table tbody tr");
  expect(rows).toHaveLength(STATISTIC_NAMES.length);
});

test("the ranking appears only after Show the ranking, then its status line is read", async () => {
  await render(<IdentifyPanel text={letters(300, 5)} onOpenView={() => {}} />);
  expect(document.querySelector("ol.ident-ranking")).toBeNull();
  await page
    .getByRole("button", { name: "Show the ranking", exact: true })
    .click();
  await expect
    .element(page.getByRole("status"))
    .toHaveTextContent(
      "Ranking shown. Nine families, best first. Ties are marked.",
    );
  const cards = document.querySelectorAll("ol.ident-ranking > li");
  expect(cards.length).toBeGreaterThanOrEqual(8);
  expect(cards.length).toBeLessThanOrEqual(9);
  await expect
    .element(
      page.getByText(
        "In testing on another book, the family ranked first was the right one for",
        { exact: false },
      ),
    )
    .toBeVisible();
});

test("the empty text shows its copy and no button", async () => {
  await render(<IdentifyPanel text="" onOpenView={() => {}} />);
  await expect
    .element(
      page.getByText(
        "Nothing to analyse yet. Paste text above to see its measurements.",
        { exact: false },
      ),
    )
    .toBeVisible();
  expect(
    page.getByRole("button", { name: "Show the ranking" }).query(),
  ).toBeNull();
});

test("a text over the limit names the first characters it reads", async () => {
  await render(
    <IdentifyPanel
      text={letters(ANALYSIS_CHAR_LIMIT + 200, 6)}
      onOpenView={() => {}}
    />,
  );
  await expect
    .element(
      page.getByText(
        "The lab names the first 4,000 characters it reads, and the ranking uses those.",
        { exact: false },
      ),
    )
    .toBeVisible();
});

test("a changed text clears a shown ranking", async () => {
  const screen = await render(
    <IdentifyPanel text={letters(300, 7)} onOpenView={() => {}} />,
  );
  await page
    .getByRole("button", { name: "Show the ranking", exact: true })
    .click();
  expect(document.querySelector("ol.ident-ranking")).not.toBeNull();
  await screen.rerender(
    <IdentifyPanel text={letters(300, 8)} onOpenView={() => {}} />,
  );
  expect(document.querySelector("ol.ident-ranking")).toBeNull();
  await expect
    .element(page.getByText("The ranking is not shown yet.", { exact: false }))
    .toBeVisible();
});

test("a measurement's view link reports its view and writes no fragment", async () => {
  const onOpenView = vi.fn();
  await render(
    <IdentifyPanel text={letters(300, 9)} onOpenView={onOpenView} />,
  );
  const before = window.location.href;
  await page
    .getByRole("link", { name: "Index and entropy", exact: true })
    .click();
  expect(onOpenView).toHaveBeenCalledWith({ section: "index-entropy" });
  expect(window.location.href).toBe(before);
});

// A tie card read from a synthetic ranking: Autokey first at 300 letters is a fixed tie with Enigma (D-11).
const TIE_ORDER: FamilyName[] = [
  "Autokey",
  "English",
  "Enigma",
  "Hill2",
  "Hill3",
  "Playfair",
  "Vigenere",
  "Monoalphabetic",
  "Transposition",
];

function tieFixture() {
  const candidates: Candidate[] = TIE_ORDER.map((family, index) => ({
    family,
    inside: 9 - index,
    distance: index === 0 ? 0.1 : index === 2 ? 9 : 4,
    fits: STATISTIC_NAMES.map(() => index % 2 === 0),
  }));
  const confusion: ConfusionFile = { families: TIE_ORDER, byLength: [] };
  const tie = findTie(candidates, 300, 200, confusion);
  const entries = rankedEntries(candidates, tie);
  const measurements = Object.fromEntries(
    STATISTIC_NAMES.map((stat) => [stat, 0.5]),
  ) as Parameters<typeof RankingList>[0]["measurements"];
  return { candidates, entries, measurements };
}

test("a fixed tie card names both families, its reason and rank 1", async () => {
  const { candidates, entries, measurements } = tieFixture();
  await render(
    <RankingList
      entries={entries}
      candidates={candidates}
      measurements={measurements}
      peakPeriod={5}
      guess="none"
      onOpenView={() => {}}
    />,
  );
  const card = document.querySelector("li.ident-card--tie");
  expect(card?.getAttribute("aria-label")).toBe(
    "Tie: Autokey and Enigma, at rank 1",
  );
  await expect
    .element(
      page.getByText(
        "Autokey and Enigma are shown as a tie from 200 to 400 letters, by the lab's fixed rule.",
        { exact: false },
      ),
    )
    .toBeVisible();
  // The open part holds the tie (two places) and the family at rank 3. The other six wait in the closed part.
  expect(openList()?.querySelectorAll(":scope > li")).toHaveLength(2);
  expect(closedList()?.querySelectorAll(":scope > li")).toHaveLength(6);
});

test("the tie card gives each family its Fits and Does not fit lists, headed by its name", async () => {
  const { candidates, entries, measurements } = tieFixture();
  await render(
    <RankingList
      entries={entries}
      candidates={candidates}
      measurements={measurements}
      peakPeriod={5}
      guess="none"
      onOpenView={() => {}}
    />,
  );
  const sides = Array.from(
    document.querySelectorAll("li.ident-card--tie .ident-card__side"),
  );
  expect(sides.map((side) => side.getAttribute("data-family"))).toEqual([
    "Autokey",
    "Enigma",
  ]);
  expect(
    Array.from(
      document.querySelectorAll("li.ident-card--tie h4.ident-card__sub"),
      (heading) => heading.textContent,
    ),
  ).toEqual(["Autokey", "Enigma"]);
  // Each side has its own Fits list, with the sentences of the template.
  for (const side of sides) {
    expect(side.querySelector(".ident-card__word--fits")?.textContent).toBe(
      "Fits",
    );
    expect(side.querySelector("ul.ident-card__list li")?.textContent).toContain(
      "close to the typical",
    );
  }
});

test("the open part numbers 1 and 3 on a tie, and the closed part starts at 4", async () => {
  const { candidates, entries, measurements } = tieFixture();
  await render(
    <RankingList
      entries={entries}
      candidates={candidates}
      measurements={measurements}
      peakPeriod={5}
      guess="none"
      onOpenView={() => {}}
    />,
  );
  const openItems = Array.from(openList()?.children ?? []);
  expect(openItems.map((item) => (item as HTMLLIElement).value)).toEqual([
    1, 3,
  ]);
  expect(closedList()?.getAttribute("start")).toBe("4");
  expect(
    Array.from(
      closedList()?.children ?? [],
      (item) => (item as HTMLLIElement).value,
    ),
  ).toEqual([4, 5, 6, 7, 8, 9]);
});

// The open part keeps the first three places, and the rest wait behind one Collapsible.
test("the first three places are open, and the other six wait in a closed part", async () => {
  await render(<IdentifyPanel text={VIGENERE_300} onOpenView={() => {}} />);
  await showRanking();
  const open = openList();
  expect(
    Array.from(open?.children ?? [], (item) =>
      item.getAttribute("data-family"),
    ),
  ).toEqual(["Vigenere", "Autokey", "Hill2"]);
  expect(closedList()?.getAttribute("start")).toBe("4");
  expect(closedList()?.children).toHaveLength(6);
  const trigger = page.getByRole("button", {
    name: "Show the other 6 families",
    exact: true,
  });
  await expect.element(trigger).toHaveAttribute("aria-expanded", "false");
  expect(closedList()?.parentElement?.hidden).toBe(true);
  await trigger.click();
  await expect.element(trigger).toHaveAttribute("aria-expanded", "true");
  expect(closedList()?.parentElement?.hidden).toBe(false);
});

test("a guess that is ranked first reads Matches your guess", async () => {
  await render(<IdentifyPanel text={VIGENERE_300} onOpenView={() => {}} />);
  await showRanking();
  await chooseGuess(FAMILY_LABEL.Vigenere);
  await expect
    .element(page.getByTestId("ident-guess-result"))
    .toHaveTextContent("Matches your guess");
});

test("a guess in the tie reads that it is in the tie at 1, and the tie card names both", async () => {
  await render(<IdentifyPanel text={AUTOKEY_300} onOpenView={() => {}} />);
  await showRanking();
  await chooseGuess(FAMILY_LABEL.Enigma);
  // Enigma scored fourth, so the result explains why a family that is in the tie at 1 is not placed by its score.
  await expect
    .element(page.getByTestId("ident-guess-result"))
    .toHaveTextContent(
      "Your guess, Enigma, is in the tie at 1. Its score ranks it 4 of 9. The tie of Autokey and Enigma holds places 1 and 2.",
    );
  expect(document.querySelector("li.ident-card--tie")).not.toBeNull();
});

test("a guess ranked lower reads its place of 9 and opens the closed part", async () => {
  await render(<IdentifyPanel text={PLAYFAIR_1000} onOpenView={() => {}} />);
  await showRanking();
  const trigger = page.getByRole("button", {
    name: "Show the other 6 families",
    exact: true,
  });
  await expect.element(trigger).toHaveAttribute("aria-expanded", "false");
  await chooseGuess(FAMILY_LABEL.English);
  await expect
    .element(page.getByTestId("ident-guess-result"))
    .toHaveTextContent("Your guess, English, is ranked 9 of 9.");
  await expect.element(trigger).toHaveAttribute("aria-expanded", "true");
  expect(closedList()?.parentElement?.hidden).toBe(false);
});

test("the accuracy line names the closest measured length below a text", async () => {
  await render(<IdentifyPanel text={VIGENERE_300} onOpenView={() => {}} />);
  await showRanking();
  await expect
    .element(page.getByTestId("ident-accuracy"))
    .toHaveTextContent(
      "In testing on another book, the family ranked first was the right one for 75 percent of texts with 200 letters, the measured length closest below yours. Figures as of 2026-12-28.",
    );
});

test("the accuracy line drops the closest clause at a measured length, and says so", async () => {
  await render(<IdentifyPanel text={letters(200, 11)} onOpenView={() => {}} />);
  await showRanking();
  const line = document.querySelector('[data-testid="ident-accuracy"]');
  expect(line?.textContent).toContain(
    "the family ranked first was the right one for 75 percent of texts with 200 letters. Figures as of 2026-12-28.",
  );
  expect(line?.textContent).not.toContain("closest below");
});

test("a shown fixed tie says the figures do not measure it (C-08)", async () => {
  await render(<IdentifyPanel text={AUTOKEY_300} onOpenView={() => {}} />);
  await showRanking();
  const line = document.querySelector('[data-testid="ident-accuracy"]');
  expect(line?.textContent).toContain(
    "The fixed Autokey and Enigma tie is not measured in these figures.",
  );
  expect(line?.textContent).not.toContain("A tie counts only");
});

test("a fixed tie card shows the real gap and never says the scores are equal (C-02)", async () => {
  const { candidates, entries, measurements } = tieFixture();
  await render(
    <RankingList
      entries={entries}
      candidates={candidates}
      measurements={measurements}
      peakPeriod={5}
      guess="none"
      onOpenView={() => {}}
    />,
  );
  const card = document.querySelector("li.ident-card--tie");
  // The fixture's Autokey and Enigma distances are 0.1 and 9, so the gap is 8.90.
  expect(card?.textContent).toContain(
    "The two scores differ by 8.90 inter-quartile units. The fixed tie holds them together whatever the gap.",
  );
  expect(card?.textContent).not.toContain("do not separate");
});

test("a guess that the tie moves down reads its score place and names the tie (C-02)", async () => {
  await render(<IdentifyPanel text={AUTOKEY_300} onOpenView={() => {}} />);
  await showRanking();
  // Hill3 scored second, but the tie holds places 1 and 2, so it is shown third.
  await chooseGuess(FAMILY_LABEL.Hill3);
  await expect
    .element(page.getByTestId("ident-guess-result"))
    .toHaveTextContent(
      "Your guess, Hill, 3 by 3, is ranked 3 of 9. Its score ranks it 2 of 9. The tie of Autokey and Enigma holds places 1 and 2.",
    );
});

test("the caption names the nine measurements and the views, with no template left in it", async () => {
  await render(<IdentifyPanel text={letters(300, 12)} onOpenView={() => {}} />);
  const caption = document.querySelector("table.ident-table caption");
  expect(caption?.textContent?.trim()).toBe(
    "The ranking uses all nine measurements. Each one links to the lab view that shows it.",
  );
});

test("the What it measures column is in label size and muted", async () => {
  await render(<IdentifyPanel text={letters(300, 13)} onOpenView={() => {}} />);
  const cell = document.querySelector(
    'table.ident-table td[data-label="What it measures"]',
  );
  // The label size comes from base.css, which a component test does not load, so the class is what is checked here.
  expect(cell?.classList.contains("label-muted")).toBe(true);
});

test("the bullets in a card are the page's disc, not nested circles", async () => {
  await render(<IdentifyPanel text={VIGENERE_300} onOpenView={() => {}} />);
  await showRanking();
  const list = document.querySelector("ul.ident-card__list");
  expect(list).not.toBeNull();
  expect(getComputedStyle(list as Element).listStyleType).toBe("disc");
});
