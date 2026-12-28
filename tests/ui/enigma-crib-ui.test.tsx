import "../../app/ui/tokens.css";
import "../../app/ui/base.css";
import { describe, expect, test } from "vitest";
import { render } from "vitest-browser-react";
import { page, userEvent } from "vitest/browser";
import { cribPositions } from "../../app/algorithms/enigma/attacks/cribDrag";
import { ENIGMA_PRACTICE } from "../../app/algorithms/enigma/practice";
import {
  clashCountText,
  CribPanel,
} from "../../app/algorithms/enigma/ui/breaks/CribPanel";
import { CribStrip } from "../../app/algorithms/enigma/ui/breaks/CribStrip";
import { enigmaLetters } from "../../app/engine/enigma";
import { PlayerProvider, usePlayer } from "../../app/ui/player/PlayerProvider";

const PRACTICE = enigmaLetters(ENIGMA_PRACTICE.ciphertext);
const PLAIN = enigmaLetters(ENIGMA_PRACTICE.hiddenPlaintext);

// Every place the crib occurs in the hidden plaintext. The UI never renders the plaintext, so the test reads it.
function truePositions(crib: string): number[] {
  const found: number[] = [];
  for (let i = 0; i + crib.length <= PLAIN.length; i++) {
    if (PLAIN.slice(i, i + crib.length) === crib) found.push(i);
  }
  return found;
}

function bodyText(): string {
  return document.body.textContent ?? "";
}

function field(): HTMLInputElement {
  const input = document.querySelector<HTMLInputElement>(
    "#demo-crib-dragging input",
  );
  if (input === null) throw new Error("no crib field");
  return input;
}

// Base UI puts the keyboard control in a range input inside the thumb.
function thumb(): HTMLInputElement {
  const element = document.querySelector<HTMLInputElement>(
    '#demo-crib-dragging input[type="range"]',
  );
  if (element === null) throw new Error("no crib slider");
  return element;
}

function thumbValue(): string {
  return thumb().value;
}

function markRows(): HTMLTableRowElement[] {
  return Array.from(
    document.querySelectorAll<HTMLTableRowElement>(
      "#demo-crib-dragging table tbody tr",
    ),
  );
}

function rowFor(startLetter: number): HTMLTableRowElement {
  const row = markRows().find(
    (candidate) =>
      candidate.querySelector("td")?.textContent === String(startLetter),
  );
  if (row === undefined)
    throw new Error(`no mark row for letter ${startLetter}`);
  return row;
}

function readoutOf(): string | null | undefined {
  return document.querySelector('[data-testid="player-state"]')?.textContent;
}

function PlayerState() {
  const index = usePlayer((state) => state.index);
  const playing = usePlayer((state) => state.playing);
  return (
    <p data-testid="player-state">{`index ${index} playing ${playing}`}</p>
  );
}

describe("Enigma crib field", () => {
  test("crib field: heading, intro and the default THE with the plain helper copy", async () => {
    await render(<CribPanel ciphertext={PRACTICE} />);
    expect(
      page.getByRole("heading", { name: "Crib dragging, by hand" }).element(),
    ).toBeTruthy();
    expect(bodyText()).toContain(
      "A crib is a word you think is in the message.",
    );
    expect(field().value).toBe("THE");
    expect(bodyText()).toContain(
      "A word or phrase you expect in the message. THE is common in English, so it is a good first try.",
    );
    // A count of allowed positions would hint at the plaintext, so the helper shows no count.
    expect(bodyText()).not.toMatch(/occurs in the practice text/);
  });

  test("crib field: clash copy says 1 clash for one and the plural for more", () => {
    expect(clashCountText(0)).toBe(
      "No clashes here. This position is possible.",
    );
    expect(clashCountText(1)).toBe("1 clash here. This position is ruled out.");
    expect(clashCountText(3)).toBe(
      "3 clashes here. This position is ruled out.",
    );
  });

  test("crib field: the value text at position 0 reads for letters 1 to 3", async () => {
    await render(<CribPanel ciphertext={PRACTICE} />);
    expect(bodyText()).toContain(
      "Crib starts at letter 1. It covers letters 1 to 3.",
    );
    expect(thumbValue()).toBe("0");
  });

  test("crib field: a two letter crib reports its clash count at position 0", async () => {
    await render(<CribPanel ciphertext={PRACTICE} />);
    await userEvent.fill(field(), "TH");
    const result = cribPositions(PRACTICE, "TH");
    expect(result.status).toBe("ok");
    if (result.status !== "ok") return;
    const clashes =
      result.eliminated.find((entry) => entry.position === 0)?.clashes ?? 0;
    expect(bodyText()).toContain(clashCountText(clashes));
  });

  test("crib field: an empty crib shows the length message and no strip", async () => {
    await render(<CribPanel ciphertext={PRACTICE} />);
    await userEvent.clear(field());
    await expect.poll(bodyText).toContain("Enter a crib of 2 to 26 letters.");
    expect(document.querySelector(".crib-strip")).toBeNull();
  });

  test("crib field: a crib longer than the ciphertext says so", async () => {
    await render(<CribPanel ciphertext="ABCDE" />);
    await userEvent.fill(field(), "THEEND");
    await expect
      .poll(bodyText)
      .toContain("The crib is longer than the ciphertext. Shorten the crib.");
  });

  test("crib field: a crib that fits at one position names letter 1", async () => {
    await render(<CribPanel ciphertext="ABCD" />);
    await userEvent.fill(field(), "ABCD");
    await expect
      .poll(bodyText)
      .toContain("Crib starts at letter 1. It covers letters 1 to 4.");
  });

  test("the Home, End, Page Up and Page Down keys move the slider by their rule", async () => {
    await render(<CribPanel ciphertext={PRACTICE} />);
    thumb().focus();
    await userEvent.keyboard("{End}");
    await expect.poll(() => thumbValue()).toBe(String(PRACTICE.length - 3));
    await userEvent.keyboard("{Home}");
    await expect.poll(() => thumbValue()).toBe("0");
    await userEvent.keyboard("{PageUp}");
    await expect.poll(() => thumbValue()).toBe("10");
    await userEvent.keyboard("{PageDown}");
    await expect.poll(() => thumbValue()).toBe("0");
  });

  test("the keys of the crib field and slider never reach the player", async () => {
    await render(
      <PlayerProvider lastIndex={5}>
        <PlayerState />
        <CribPanel ciphertext={PRACTICE} />
      </PlayerProvider>,
    );
    expect(readoutOf()).toBe("index 0 playing false");
    field().focus();
    await userEvent.keyboard(" ");
    await userEvent.keyboard("{ArrowRight}");
    thumb().focus();
    await userEvent.keyboard("{ArrowRight}{Home}{End}");
    await new Promise((resolve) => setTimeout(resolve, 100));
    expect(readoutOf()).toBe("index 0 playing false");
  });
});

describe("Enigma crib strip", () => {
  test("strip: a clash has a cross, the word Clash and a name, and a clear position has no clash", async () => {
    // Ciphertext ABCDEF with crib CX at position 2: the first crib letter clashes with ciphertext letter C.
    await render(<CribStrip ciphertext="ABCDEF" crib="CX" position={2} />);
    expect(
      document.querySelector(
        '[aria-label="Crib letter 1 of 2 at ciphertext letter 3, clash"]',
      ),
    ).not.toBeNull();
    expect(
      document.querySelector(
        '[aria-label="Crib letter 2 of 2 at ciphertext letter 4, no clash"]',
      ),
    ).not.toBeNull();
    expect(document.querySelectorAll(".crib-strip__cross").length).toBe(1);
    expect(bodyText()).toContain("Clash");
  });

  test("strip: a single crib letter at position 0 is named for letter 1", async () => {
    await render(<CribStrip ciphertext="ABCD" crib="AB" position={0} />);
    expect(
      document.querySelector(
        '[aria-label="Crib letter 1 of 2 at ciphertext letter 1, clash"]',
      ),
    ).not.toBeNull();
  });
});

describe("Enigma crib strip alignment", () => {
  // Each crib letter must sit in the same column as the ciphertext letter it covers, at the start, in the
  // middle and at the end of the text, and at a clash (where a cross is drawn).
  function centreOf(element: Element): number {
    const box = element.getBoundingClientRect();
    return box.left + box.width / 2;
  }

  for (const position of [0, 1, 150, PRACTICE.length - 3]) {
    test(`strip: crib letters sit under their ciphertext letters at position ${position}`, async () => {
      const crib = "THE";
      await render(
        <CribStrip ciphertext={PRACTICE} crib={crib} position={position} />,
      );
      const rows = document.querySelectorAll(".crib-strip > .crib-strip__row");
      const cipherCells = Array.from(rows[0]?.children ?? []);
      const cribCells = Array.from(rows[1]?.children ?? []);
      expect(cipherCells.length).toBe(cribCells.length);
      let covered = 0;
      cribCells.forEach((cell, column) => {
        if (!cell.classList.contains("crib-strip__cell--crib")) return;
        covered++;
        expect(
          Math.abs(centreOf(cell) - centreOf(cipherCells[column]!)),
        ).toBeLessThan(1);
      });
      expect(covered).toBe(crib.length);
    });
  }

  test("strip: a clash letter with its cross stays in the ciphertext column", async () => {
    // Ciphertext starts with C, so crib C at position 0 clashes with the letter above it.
    await render(<CribStrip ciphertext="CABCDE" crib="CX" position={0} />);
    const rows = document.querySelectorAll(".crib-strip > .crib-strip__row");
    const clashCell = rows[1]?.children[0] as HTMLElement | undefined;
    expect(clashCell?.classList.contains("crib-strip__cell--clash")).toBe(true);
    expect(
      Math.abs(centreOf(clashCell!) - centreOf(rows[0]!.children[0]!)),
    ).toBeLessThan(1);
  });
});

describe("Enigma mark every position", () => {
  test("marks: the table sits in a labelled scroll box that takes a tab stop and is at most 320px tall", async () => {
    await render(<CribPanel ciphertext={PRACTICE} />);
    await page.getByRole("button", { name: "Mark every position" }).click();
    await expect.poll(() => markRows().length).toBeGreaterThan(0);
    const box = document.querySelector<HTMLElement>(".crib-marks__scroll");
    expect(box).not.toBeNull();
    expect(box?.getAttribute("role")).toBe("region");
    expect(box?.getAttribute("aria-label")).toBeTruthy();
    expect(box?.tabIndex).toBe(0);
    expect(
      box?.contains(document.querySelector("#demo-crib-dragging table")),
    ).toBe(true);
    expect(box!.getBoundingClientRect().height).toBeLessThanOrEqual(320);
  });

  test("marks: the table opens with one row per position and the summary matches the engine", async () => {
    await render(<CribPanel ciphertext={PRACTICE} />);
    expect(markRows().length).toBe(0);
    await page.getByRole("button", { name: "Mark every position" }).click();
    const result = cribPositions(PRACTICE, "THE");
    if (result.status !== "ok") throw new Error("crib refused");
    await expect.poll(() => markRows().length).toBe(PRACTICE.length - 3 + 1);
    expect(bodyText()).toContain(
      `${result.allowed.length} of ${PRACTICE.length - 3 + 1} positions are possible. This narrows the positions. It does not find the key.`,
    );
  });

  test("marks: the true position of THE is listed as Possible", async () => {
    await render(<CribPanel ciphertext={PRACTICE} />);
    await page.getByRole("button", { name: "Mark every position" }).click();
    await expect.poll(() => markRows().length).toBeGreaterThan(0);
    for (const position of truePositions("THE")) {
      expect(rowFor(position + 1).textContent).toContain("Possible");
    }
  });

  test("marks: an empty crib says there is nothing to mark and the table does not open", async () => {
    await render(<CribPanel ciphertext={PRACTICE} />);
    await userEvent.clear(field());
    await page.getByRole("button", { name: "Mark every position" }).click();
    await expect
      .poll(bodyText)
      .toContain("Enter a crib first. Nothing to mark.");
    expect(document.querySelector("#demo-crib-dragging table")).toBeNull();
  });

  test("marks: Clear the marks closes the table, and changing the crib clears it too", async () => {
    await render(<CribPanel ciphertext={PRACTICE} />);
    await page.getByRole("button", { name: "Mark every position" }).click();
    await expect.poll(() => markRows().length).toBeGreaterThan(0);
    await page.getByRole("button", { name: "Clear the marks" }).click();
    expect(document.querySelector("#demo-crib-dragging table")).toBeNull();
    await page.getByRole("button", { name: "Mark every position" }).click();
    await expect.poll(() => markRows().length).toBeGreaterThan(0);
    await userEvent.fill(field(), "TH");
    expect(document.querySelector("#demo-crib-dragging table")).toBeNull();
  });

  test("marks: the caption reads as the page copy says", async () => {
    await render(<CribPanel ciphertext={PRACTICE} />);
    await page.getByRole("button", { name: "Mark every position" }).click();
    await expect
      .poll(bodyText)
      .toContain(
        "Each possible position still needs the rotors to be checked. Crib dragging does not find the rotors or the plugboard.",
      );
  });

  test("privacy: no three words of the hidden practice plaintext are on the page", async () => {
    await render(<CribPanel ciphertext={PRACTICE} />);
    await page.getByRole("button", { name: "Mark every position" }).click();
    await expect.poll(() => markRows().length).toBeGreaterThan(0);
    const words = ENIGMA_PRACTICE.hiddenPlaintext.split(" ");
    for (let i = 0; i + 3 <= words.length; i++) {
      const phrase = words.slice(i, i + 3).join(" ");
      expect(bodyText()).not.toContain(phrase);
    }
  });
});
