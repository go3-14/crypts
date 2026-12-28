// The "Which cipher is this?" section (plan 04-45, UI-SPEC section 7): the header, the too-short line, the
// measurement table, the show button and its status line, the ranking and its tie card, the accuracy line, the
// view links, and the states for an empty text, an over-long text and a changed text.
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
import { STATISTIC_NAMES } from "../../app/lab/identify/statistics";
import { ANALYSIS_CHAR_LIMIT } from "../../app/engine/limits";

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
        "In testing on another book, the top family was right for",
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
test("a fixed tie card names both families, its reason and rank 1", async () => {
  const order: FamilyName[] = [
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
  const candidates: Candidate[] = order.map((family, index) => ({
    family,
    inside: 9 - index,
    distance: index === 0 ? 0.1 : index === 2 ? 9 : 4,
    fits: STATISTIC_NAMES.map(() => index % 2 === 0),
  }));
  const confusion: ConfusionFile = { families: order, byLength: [] };
  const tie = findTie(candidates, 300, 200, confusion);
  const entries = rankedEntries(candidates, tie);
  const measurements = Object.fromEntries(
    STATISTIC_NAMES.map((stat) => [stat, 0.5]),
  ) as Parameters<typeof RankingList>[0]["measurements"];
  await render(
    <RankingList
      entries={entries}
      measurements={measurements}
      peakPeriod={5}
      onOpenView={() => {}}
    />,
  );
  const card = document.querySelector("li.ident-card--tie");
  expect(card?.getAttribute("aria-label")).toBe(
    "Tie: Autokey and Enigma, at rank 1",
  );
  await expect
    .element(
      page.getByText("Autokey and Enigma are a tie from 200 to 400 letters.", {
        exact: false,
      }),
    )
    .toBeVisible();
  expect(document.querySelectorAll("ol.ident-ranking > li")).toHaveLength(8);
});
