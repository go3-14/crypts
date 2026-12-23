import "../../../app/ui/tokens.css";
import "../../../app/ui/base.css";
import { expect, test } from "vitest";
import { page } from "vitest/browser";
import { render } from "vitest-browser-react";
import { MemoryRouter } from "react-router";
import AesPage from "../../../app/algorithms/aes/page";

// W-5 (D-08, UI spec Filler): the zero bytes added to fill the input block look different from typed 00
// bytes and have "filler" in their accessible name. They show in the Start picture only, as the input bytes
// and the state they load. After the first operation no byte is filler.

function PageInRouter() {
  return (
    <MemoryRouter>
      <AesPage />
    </MemoryRouter>
  );
}

function startPicture(): HTMLElement {
  const picture = document.querySelector<HTMLElement>(".op-picture__body");
  if (picture === null) throw new Error("no Start picture");
  return picture;
}

// Whether each input byte (0 to 15) is drawn as filler in the input list.
function inputFillerFlags(): boolean[] {
  return Array.from(
    startPicture().querySelectorAll<HTMLElement>(".op-input__item .op-cell"),
  ).map((cell) => cell.classList.contains("op-cell--filler"));
}

// The cells of the state the Start step loads, by byte index (the grid lists them row by row, so the
// index comes from the name), with each cell's filler flag.
function loadedStateCells(): { byte: number; name: string; filler: boolean }[] {
  const after = startPicture().querySelector<HTMLElement>(
    '[data-part="after"]',
  );
  return Array.from(
    after?.querySelectorAll<HTMLElement>('[role="gridcell"]') ?? [],
  ).map((cell) => {
    const name = cell.getAttribute("aria-label") ?? "";
    const byte = Number(/byte (\d+),/.exec(name)?.[1] ?? Number.NaN);
    return {
      byte,
      name,
      filler: cell.classList.contains("state-grid__cell--filler"),
    };
  });
}

async function typePlaintext(hex: string) {
  await page.getByRole("textbox", { name: "Plaintext", exact: true }).fill(hex);
}

test("two typed bytes: the other fourteen input bytes are filler, in the input list and in the loaded state", async () => {
  await page.viewport(1280, 900);
  await render(<PageInRouter />);
  await typePlaintext("4142");

  const flags = inputFillerFlags();
  expect(flags).toHaveLength(16);
  expect(flags.slice(0, 2)).toEqual([false, false]);
  expect(flags.slice(2).every((flag) => flag)).toBe(true);

  const state = loadedStateCells();
  expect(state).toHaveLength(16);
  expect(state.filter((cell) => cell.filler)).toHaveLength(14);
  const byByte = [...state].sort((a, b) => a.byte - b.byte);
  for (const [index, cell] of byByte.entries()) {
    expect(cell.byte).toBe(index);
    expect(cell.name.includes("filler")).toBe(index >= 2);
  }
  // The filler bytes read as 00, so the word and the hatch are what tells them from typed 00 bytes.
  expect(
    Array.from(
      startPicture().querySelectorAll(".op-input__item .op-cell__value"),
    )
      .slice(2)
      .every((value) => value.textContent?.trim() === "00"),
  ).toBe(true);
});

test("a typed 00 in third place is a byte of the input, not filler", async () => {
  await page.viewport(1280, 900);
  await render(<PageInRouter />);
  await typePlaintext("414200");

  const flags = inputFillerFlags();
  expect(flags.slice(0, 3)).toEqual([false, false, false]);
  expect(flags.slice(3).every((flag) => flag)).toBe(true);
  const state = loadedStateCells();
  const byByte = [...state].sort((a, b) => a.byte - b.byte);
  expect(byByte[2]?.name.includes("filler")).toBe(false);
  expect(byByte[3]?.name.includes("filler")).toBe(true);
  expect(byByte[2]?.filler).toBe(false);
});

test("sixteen typed bytes: no byte is filler", async () => {
  await page.viewport(1280, 900);
  await render(<PageInRouter />);
  await typePlaintext("00112233445566778899aabbccddeeff");
  expect(inputFillerFlags().some((flag) => flag)).toBe(false);
  expect(loadedStateCells().some((cell) => cell.filler)).toBe(false);
});

test("after the first operation no byte is filler", async () => {
  await page.viewport(1280, 900);
  await render(<PageInRouter />);
  await typePlaintext("4142");
  await page
    .getByRole("button", { name: "Step forward", exact: true })
    .first()
    .click();
  expect(document.querySelectorAll(".op-cell--filler")).toHaveLength(0);
  expect(document.querySelectorAll(".state-grid__cell--filler")).toHaveLength(
    0,
  );
  expect(
    Array.from(document.querySelectorAll('[role="gridcell"]')).some((cell) =>
      (cell.getAttribute("aria-label") ?? "").includes("filler"),
    ),
  ).toBe(false);
});
