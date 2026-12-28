import "../../app/ui/tokens.css";
import "../../app/ui/base.css";
import { afterEach, describe, expect, test } from "vitest";
import { page } from "vitest/browser";
import { render } from "vitest-browser-react";
import { railDecrypt, railEncrypt } from "../../app/engine/railfence";
import { RAIL_PRACTICE } from "../../app/algorithms/rail-fence/practice";
import { RailBreaks } from "../../app/algorithms/rail-fence/ui/breaks/RailBreaks";
import {
  HAND_RANGE_COPY,
  HandRail,
} from "../../app/algorithms/rail-fence/ui/breaks/HandRail";
import {
  BUTTON_LABEL,
  HIDDEN_COPY,
  reliabilityBody,
  SHORT_TEXT_COPY,
} from "../../app/algorithms/rail-fence/ui/breaks/RailRanking";
import { rankingReliability } from "../../app/algorithms/rail-fence/reliability";
import { useState } from "react";

const PRACTICE = RAIL_PRACTICE.ciphertext;
const PRACTICE_RAILS = RAIL_PRACTICE.hiddenRails;

afterEach(async () => {
  await page.viewport(1280, 900);
});

function panel(): HTMLElement {
  const found = document.getElementById("demo-brute-force-rails");
  if (found === null) throw new Error("the live panel is not mounted");
  return found;
}

function handInput(): HTMLInputElement {
  const found = panel().querySelector<HTMLInputElement>(".rail-hand__input");
  if (found === null) throw new Error("the hand field is not mounted");
  return found;
}

function rankingTable(): HTMLTableElement | null {
  return panel().querySelector<HTMLTableElement>(".rail-ranking__table");
}

async function typeCount(value: string) {
  await page.elementLocator(handInput()).fill(value);
}

async function pressRank() {
  await page.getByRole("button", { name: BUTTON_LABEL }).click();
  await expect.poll(() => rankingTable()).not.toBeNull();
}

describe("the hand rail count", () => {
  test("shows the first 32 letters of the text read with the typed count", async () => {
    await render(
      <RailBreaks ciphertext={PRACTICE} practiceRails={PRACTICE_RAILS} />,
    );
    await typeCount("4");
    const expected = railDecrypt(PRACTICE, 4).slice(0, 32);
    await expect
      .poll(() => panel().querySelector(".rail-hand__result")?.textContent)
      .toBe(`With 4 rails the text reads: ${expected}.`);
  });

  test("a value outside 2 to 10 shows the range copy, keeps the value and shows no result", async () => {
    await render(
      <RailBreaks ciphertext={PRACTICE} practiceRails={PRACTICE_RAILS} />,
    );
    await typeCount("1");
    await expect
      .poll(() => panel().querySelector(".rail-hand__message")?.textContent)
      .toBe(HAND_RANGE_COPY);
    expect(handInput().value).toBe("1");
    expect(panel().querySelector(".rail-hand__result")).toBeNull();
  });

  test("the hand field alone reads the text for a given count", async () => {
    function Harness() {
      const [rails, setRails] = useState<number | null>(3);
      return (
        <HandRail
          ciphertext={railEncrypt("ABCDEFGHIJKL", 3)}
          rails={rails}
          onRailsChange={setRails}
        />
      );
    }
    await render(<Harness />);
    await expect
      .poll(() => document.querySelector(".rail-hand__result")?.textContent)
      .toBe("With 3 rails the text reads: ABCDEFGHIJKL.");
  });
});

describe("the ranking", () => {
  test("before the button is pressed the practice count is not on the page", async () => {
    await render(
      <RailBreaks ciphertext={PRACTICE} practiceRails={PRACTICE_RAILS} />,
    );
    expect(panel().textContent).toContain(HIDDEN_COPY);
    expect(rankingTable()).toBeNull();
    expect(panel().textContent).not.toContain("Your count");
    expect(panel().textContent).not.toContain("The practice count is");
  });

  test("after the button the table has nine rows, row 1 is Top and the practice count is first", async () => {
    await render(
      <RailBreaks ciphertext={PRACTICE} practiceRails={PRACTICE_RAILS} />,
    );
    await pressRank();
    const rows = Array.from(rankingTable()?.querySelectorAll("tbody tr") ?? []);
    expect(rows).toHaveLength(9);
    expect(rows[0]?.textContent).toContain("Top");
    expect(rows[0]?.querySelector("td[data-label='Rails']")?.textContent).toBe(
      String(PRACTICE_RAILS),
    );
    expect(rankingTable()?.querySelectorAll("button")).toHaveLength(0);
  });

  test("the pick result reads the match sentence when the typed count is the practice count", async () => {
    await render(
      <RailBreaks ciphertext={PRACTICE} practiceRails={PRACTICE_RAILS} />,
    );
    await pressRank();
    await typeCount(String(PRACTICE_RAILS));
    await expect
      .poll(() => panel().querySelector(".rail-ranking__pick")?.textContent)
      .toBe("Your count, 4, was the practice count.");
  });

  test("the pick result reads the miss sentence with the practice count", async () => {
    await render(
      <RailBreaks ciphertext={PRACTICE} practiceRails={PRACTICE_RAILS} />,
    );
    await pressRank();
    await typeCount("2");
    await expect
      .poll(() => panel().querySelector(".rail-ranking__pick")?.textContent)
      .toBe(
        "Your count, 2, was not the practice count. The practice count is 4.",
      );
  });

  test("the reliability note reads the measured rate at the measured length", async () => {
    await render(
      <RailBreaks ciphertext={PRACTICE} practiceRails={PRACTICE_RAILS} />,
    );
    await pressRank();
    const note = panel().querySelector(".reliability-hint")?.textContent ?? "";
    expect(note).toContain(
      "At 100 letters, the rail count was exact in 180 of 180 runs.",
    );
  });

  test("a text of one letter shows the short copy and no ranking", async () => {
    await render(<RailBreaks ciphertext="A" practiceRails={PRACTICE_RAILS} />);
    expect(panel().textContent).toContain(SHORT_TEXT_COPY);
    expect(
      Array.from(panel().querySelectorAll("button")).some(
        (button) => button.textContent === BUTTON_LABEL,
      ),
    ).toBe(false);
  });

  test("a short text shows only the rail counts up to its length", async () => {
    await render(
      <RailBreaks ciphertext="ABCDE" practiceRails={PRACTICE_RAILS} />,
    );
    await pressRank();
    const rows = Array.from(rankingTable()?.querySelectorAll("tbody tr") ?? []);
    expect(rows).toHaveLength(4);
    expect(panel().textContent).toContain(
      "Not measured below 50 letters. The ranking runs anyway.",
    );
  });
});

describe("reliability copy", () => {
  test("an unmeasured count reads its Not measured sentence", () => {
    const reading = rankingReliability(100);
    expect(
      reliabilityBody({
        ...reading,
        status: "not-measured",
        band: "not-measured",
        reason: "count",
        rails: 11,
        measuredLength: null,
        successes: null,
        texts: null,
      }),
    ).toBe(
      "Not measured for rail count 11 at 100 letters. The ranking runs anyway.",
    );
  });

  test("a text below the shortest length reads Not measured below 50 letters", () => {
    expect(reliabilityBody(rankingReliability(30))).toBe(
      "Not measured below 50 letters. The ranking runs anyway.",
    );
  });

  test("the demo anchor is the live container", async () => {
    await render(
      <RailBreaks ciphertext={PRACTICE} practiceRails={PRACTICE_RAILS} />,
    );
    expect(panel().id).toBe("demo-brute-force-rails");
  });
});
