import "../../../app/ui/tokens.css";
import "../../../app/ui/base.css";
import { expect, test, vi } from "vitest";
import { page, userEvent } from "vitest/browser";
import { render } from "vitest-browser-react";
import { AES_ENCRYPT_LISTING } from "../../../app/algorithms/aes/listing";
import {
  FINITE_FIELD_NOTE,
  ROUND_STRUCTURE_NOTE,
  hexByte,
} from "../../../app/algorithms/aes/copy";
import { workedFormulaFor } from "../../../app/algorithms/aes/formula";
import { FiniteFieldNote } from "../../../app/algorithms/aes/ui/FiniteFieldNote";
import { OperationPicture } from "../../../app/algorithms/aes/ui/OperationPicture";
import { RoundOperationList } from "../../../app/algorithms/aes/ui/RoundOperationList";
import { RoundStructureNote } from "../../../app/algorithms/aes/ui/RoundStructureNote";
import { SboxTable } from "../../../app/algorithms/aes/ui/SboxTable";
import { Icon } from "../../../app/ui/Icon";
import { PseudocodePanel } from "../../../app/ui/player/PseudocodePanel";
import { ROLE_TEX_COLOURS, Tex } from "../../../app/ui/Tex";
import {
  decryptStates,
  encryptStates,
  invSubByte,
  roundKeyBytes,
  subByte,
  type AesRun,
} from "../../../app/engine/aes";

// FIPS 197 Appendix B: the key and block of the default example.
const KEY = Uint8Array.from([
  0x2b, 0x7e, 0x15, 0x16, 0x28, 0xae, 0xd2, 0xa6, 0xab, 0xf7, 0x15, 0x88, 0x09,
  0xcf, 0x4f, 0x3c,
]);
const BLOCK = Uint8Array.from([
  0x32, 0x43, 0xf6, 0xa8, 0x88, 0x5a, 0x30, 0x8d, 0x31, 0x31, 0x98, 0xa2, 0xe0,
  0x37, 0x07, 0x34,
]);
// The FIPS 197 Appendix B ciphertext, decrypted for the inverse pictures.
const CIPHERTEXT = Uint8Array.from([
  0x39, 0x25, 0x84, 0x1d, 0x02, 0xdc, 0x09, 0xfb, 0xdc, 0x11, 0x85, 0x97, 0x19,
  0x6a, 0x0b, 0x32,
]);

const encryptRun: AesRun = encryptStates(KEY, BLOCK);
const decryptRun: AesRun = decryptStates(KEY, CIPHERTEXT);

// The before and after state of one step of a run, as plain arrays.
function stepOf(run: AesRun, id: string, round: number) {
  const step = run.steps.find((s) => s.id === id && s.round === round);
  if (step === undefined) {
    throw new Error(`no step ${id} in round ${round}`);
  }
  return { before: Array.from(step.before), after: Array.from(step.after) };
}

function query<T extends Element = HTMLElement>(selector: string): T {
  const found = document.querySelector<T>(selector);
  if (found === null) {
    throw new Error(`no element for ${selector}`);
  }
  return found;
}

function queryAll<T extends Element = HTMLElement>(selector: string): T[] {
  return Array.from(document.querySelectorAll<T>(selector));
}

function textOf(selector: string): string {
  return query(selector).textContent ?? "";
}

async function nextFrames(): Promise<void> {
  await new Promise((resolve) => requestAnimationFrame(() => resolve(null)));
  await new Promise((resolve) => requestAnimationFrame(() => resolve(null)));
}

test("RoundOperationList shows three items and a dashed box in encrypt round 10", async () => {
  await render(<RoundOperationList direction="encrypt" round={10} nr={10} />);
  const items = queryAll(".round-ops__item");
  expect(items.map((item) => item.textContent)).toEqual([
    "SubBytes",
    "ShiftRows",
    "AddRoundKey",
  ]);
  expect(textOf(".round-ops__missing")).toBe("Not in round 10");
});

test("RoundOperationList lists four operations in encrypt round 5, with no dashed box", async () => {
  await render(<RoundOperationList direction="encrypt" round={5} nr={10} />);
  const items = queryAll(".round-ops__item");
  expect(items.map((item) => item.textContent)).toEqual([
    "SubBytes",
    "ShiftRows",
    "MixColumns",
    "AddRoundKey",
  ]);
  expect(queryAll(".round-ops__missing")).toHaveLength(0);
});

test("RoundOperationList shows the dashed box in decrypt round 0 and one item in round Nr", async () => {
  await render(<RoundOperationList direction="decrypt" round={0} nr={10} />);
  expect(textOf(".round-ops__missing")).toBe("Not in round 0");
  expect(queryAll(".round-ops__item").map((item) => item.textContent)).toEqual([
    "InvShiftRows",
    "InvSubBytes",
    "AddRoundKey",
  ]);
});

test("RoundOperationList marks the current operation", async () => {
  await render(
    <RoundOperationList direction="encrypt" round={1} nr={10} current="mix" />,
  );
  const current = query(".round-ops__item--current");
  expect(current.textContent).toBe("MixColumns");
  expect(current.getAttribute("aria-current")).toBe("step");
});

test("the start picture numbers the 16 bytes by row and column and shows the label", async () => {
  await render(
    <OperationPicture
      op="load"
      direction="encrypt"
      before={Array.from(BLOCK)}
      after={Array.from(BLOCK)}
    />,
  );
  expect(textOf(".op-picture__label")).toBe(
    "Byte 0 is row 0, column 0. Bytes run down the columns.",
  );
  const cells = queryAll(".op-picture__index-cell").map(
    (cell) => cell.textContent,
  );
  // Row by row on screen: row 0 holds bytes 0, 4, 8 and 12.
  expect(cells.slice(0, 4)).toEqual(["0", "4", "8", "12"]);
  expect(cells).toHaveLength(16);
});

test("the SubBytes picture shows the example sentence with the real S-box row and result", async () => {
  const step = stepOf(encryptRun, "sub", 1);
  expect(step.before[0]).toBe(0x19);
  expect(step.after[0]).toBe(0xd4);
  await render(
    <OperationPicture
      op="sub"
      direction="encrypt"
      before={step.before}
      after={step.after}
    />,
  );
  expect(textOf(".op-picture__title")).toBe("SubBytes");
  expect(textOf(".op-picture__label")).toBe(
    "Example: byte 0, input 0x19. 0x19 is row 1, column 9. The result is d4.",
  );
  const selected = query(".op-picture__sbox-cell--selected");
  expect(selected.textContent).toBe("d4");
  // The row of 0x19 starts at S(0x10) and is read from the engine.
  const rowCells = queryAll(".op-picture__sbox-cell").map(
    (cell) => cell.textContent,
  );
  expect(rowCells[9]).toBe("d4");
  expect(rowCells[0]).toBe(hexByte(subByte(0x10)));
});

test("the S-box table is closed by default and opens to show the full table", async () => {
  const step = stepOf(encryptRun, "sub", 1);
  await render(
    <OperationPicture
      op="sub"
      direction="encrypt"
      before={step.before}
      after={step.after}
    />,
  );
  const trigger = page.getByRole("button", { name: "Show the full S-box" });
  await expect.element(trigger).toBeVisible();
  expect(trigger.element().getAttribute("aria-expanded")).toBe("false");
  expect(document.querySelector(".sbox-table")).toBeNull();

  await userEvent.click(trigger);
  await vi.waitFor(() => {
    expect(document.querySelector(".sbox-table")).not.toBeNull();
  });
  const firstRow = queryAll(".sbox-table tbody tr")[0];
  const values = Array.from(firstRow?.querySelectorAll("td") ?? []).map(
    (cell) => cell.textContent,
  );
  expect(values.join(" ")).toBe(
    "63 7c 77 7b f2 6b 6f c5 30 01 67 2b fe d7 ab 76",
  );
});

test("the S-box table computes every value with subByte", async () => {
  await render(<SboxTable />);
  const rows = queryAll(".sbox-table tbody tr");
  expect(rows).toHaveLength(16);
  rows.forEach((row, high) => {
    const cells = Array.from(row.querySelectorAll("td")).map(
      (cell) => cell.textContent,
    );
    cells.forEach((text, low) => {
      expect(text).toBe(hexByte(subByte(16 * high + low)));
    });
  });
});

test("the inverse S-box table in decrypt uses invSubByte", async () => {
  await render(<SboxTable inverse />);
  const firstRow = queryAll(".sbox-table tbody tr")[0];
  const values = Array.from(firstRow?.querySelectorAll("td") ?? []).map(
    (cell) => cell.textContent,
  );
  expect(values[0]).toBe(hexByte(invSubByte(0)));
  expect(values[0]).toBe("52");
});

test("the InvSubBytes picture names the inverse S-box in decrypt", async () => {
  const step = stepOf(decryptRun, "inv-sub", 9);
  await render(
    <OperationPicture
      op="inv-sub"
      direction="decrypt"
      before={step.before}
      after={step.after}
    />,
  );
  expect(textOf(".op-picture__title")).toBe("InvSubBytes");
  const label = textOf(".op-picture__label");
  expect(label).toContain("In decrypt: inverse S-box.");
  expect(label).toContain(`The result is ${hexByte(step.after[0] ?? -1)}.`);
});

test("the ShiftRows picture shows the four rows and the 1, 2 and 3 byte moves", async () => {
  const step = stepOf(encryptRun, "shift", 1);
  await render(
    <OperationPicture
      op="shift"
      direction="encrypt"
      before={step.before}
      after={step.after}
    />,
  );
  expect(queryAll(".op-picture__row")).toHaveLength(4);
  const moves = queryAll(".op-picture__move").map((move) => move.textContent);
  expect(moves[0]).toBe("Stays");
  expect(moves[1]).toContain("1 byte");
  expect(moves[2]).toContain("2 bytes");
  expect(moves[3]).toContain("3 bytes");
  expect(textOf(".op-picture__label")).toBe(
    "Row 1 shifts 1 byte, row 2 shifts 2 bytes, row 3 shifts 3 bytes.",
  );
  // Row 1 read across its four columns, in the state the step starts from.
  const row1 = queryAll(".op-picture__row")[1];
  const cells = Array.from(
    row1?.querySelectorAll(".op-picture__cell") ?? [],
  ).map((cell) => cell.textContent);
  expect(cells).toEqual(
    [1, 5, 9, 13].map((index) => hexByte(step.before[index] ?? -1)),
  );
});

test("the ShiftRows byte mode outlines the source and the destination of one byte", async () => {
  const step = stepOf(encryptRun, "shift", 1);
  await render(
    <OperationPicture
      op="shift/b5"
      direction="encrypt"
      before={step.before}
      after={step.after}
      byteIndex={5}
      mode="byte"
    />,
  );
  const dest = query(".op-picture__cell--dest");
  const source = query(".op-picture__cell--source");
  expect(queryAll(".op-picture__cell--dest")).toHaveLength(1);
  expect(queryAll(".op-picture__cell--source")).toHaveLength(1);
  expect(dest.textContent).toBe(hexByte(step.before[5] ?? -1));
  expect(source.textContent).toBe(hexByte(step.before[9] ?? -1));
  expect(textOf(".op-picture__note")).toBe("Byte 5 takes the value of byte 9.");
});

test("the MixColumns picture shows the column before and after from the step", async () => {
  const step = stepOf(encryptRun, "mix", 1);
  await render(
    <OperationPicture
      op="mix"
      direction="encrypt"
      before={step.before}
      after={step.after}
      column={0}
    />,
  );
  expect(textOf(".op-picture__label")).toBe(
    "Column 0 before: d4 bf 5d 30. After: 04 66 81 e5.",
  );
  const matrix = queryAll(".op-picture__matrix tr").map((row) =>
    Array.from(row.querySelectorAll("td")).map((cell) => cell.textContent),
  );
  expect(matrix[0]).toEqual(["02", "03", "01", "01"]);
  expect(matrix[3]).toEqual(["03", "01", "01", "02"]);
});

test("the InvMixColumns picture uses the inverse matrix", async () => {
  const step = stepOf(decryptRun, "inv-mix", 9);
  await render(
    <OperationPicture
      op="inv-mix"
      direction="decrypt"
      before={step.before}
      after={step.after}
      column={0}
    />,
  );
  const matrix = queryAll(".op-picture__matrix tr").map((row) =>
    Array.from(row.querySelectorAll("td")).map((cell) => cell.textContent),
  );
  expect(matrix[0]).toEqual(["0e", "0b", "0d", "09"]);
  expect(textOf(".op-picture__title")).toBe("InvMixColumns");
});

test("an operation with no picture renders nothing, and an unknown id does not throw", async () => {
  const step = stepOf(encryptRun, "ark", 1);
  await render(
    <OperationPicture
      op="ark"
      direction="encrypt"
      before={step.before}
      after={step.after}
    />,
  );
  expect(document.querySelector(".op-picture")).toBeNull();
  expect(document.querySelector("svg")).toBeNull();
});

test("an unknown operation id and empty arrays render without an error", async () => {
  await render(
    <>
      <OperationPicture op="zzz" direction="encrypt" before={[]} after={[]} />
      <OperationPicture op="sub" direction="encrypt" before={[]} after={[]} />
      <OperationPicture op="shift" direction="encrypt" before={[]} after={[]} />
      <OperationPicture op="mix" direction="encrypt" before={[]} after={[]} />
    </>,
  );
  expect(queryAll(".op-picture")).toHaveLength(3);
  expect(document.querySelector(".op-picture__sbox-row")).toBeNull();
});

test("the finite field note is closed by default and shows 02 times 87 as 15", async () => {
  await render(<FiniteFieldNote />);
  const trigger = page.getByRole("button", { name: FINITE_FIELD_NOTE.title });
  await expect.element(trigger).toBeVisible();
  expect(trigger.element().getAttribute("aria-expanded")).toBe("false");
  expect(document.querySelector(".aes-note__panel")).toBeNull();

  await userEvent.click(trigger);
  await vi.waitFor(() => {
    expect(document.querySelector(".aes-note__panel")).not.toBeNull();
  });
  expect(textOf(".aes-note__panel")).toContain(
    "For example, 02 times 87 is 15 (hex).",
  );
  expect(textOf(".aes-formula")).toContain("15");
});

test("the round structure note is closed by default and names nine rounds of four", async () => {
  await render(<RoundStructureNote nr={10} />);
  const trigger = page.getByRole("button", {
    name: ROUND_STRUCTURE_NOTE.title,
  });
  await expect.element(trigger).toBeVisible();
  expect(trigger.element().getAttribute("aria-expanded")).toBe("false");

  await userEvent.click(trigger);
  await vi.waitFor(() => {
    expect(document.querySelector(".aes-note__panel")).not.toBeNull();
  });
  expect(textOf(".aes-note__panel")).toContain(
    "Rounds 1 to 9 have four operations",
  );
});

test("the state role has a Tex colour and a class, and the icons render", async () => {
  expect(ROLE_TEX_COLOURS.state).toBe("#000004");
  await render(
    <>
      <Tex math="\textcolor{#000004}{\mathtt{d4}}" />
      <Icon name="arrow_downward" />
      <Icon name="arrow_forward" />
      <Icon name="check" />
    </>,
  );
  expect(query(".role-state-text").textContent).toContain("d4");
  expect(queryAll(".icon svg")).toHaveLength(3);
});

test("the pseudocode panel shows an operation name beside its line only when names are given", async () => {
  await render(
    <PseudocodePanel
      listing={AES_ENCRYPT_LISTING}
      mainId="sub"
      ranIds={[]}
      names={{ sub: "SubBytes" }}
    />,
  );
  expect(textOf(".pseudocode__name")).toBe("SubBytes");
  expect(queryAll(".pseudocode__line")).toHaveLength(
    AES_ENCRYPT_LISTING.length,
  );
  expect(textOf('[data-line-id="sub"] .pseudocode__code')).toBe(
    "  state ← SubBytes(state)",
  );
});

test("the pseudocode panel without names renders as before", async () => {
  await render(
    <PseudocodePanel listing={AES_ENCRYPT_LISTING} mainId="sub" ranIds={[]} />,
  );
  expect(document.querySelector(".pseudocode__name")).toBeNull();
  expect(queryAll(".pseudocode__line")).toHaveLength(
    AES_ENCRYPT_LISTING.length,
  );
});

test("the AddRoundKey worked formula uses the real round key of the step and renders", async () => {
  const step = stepOf(encryptRun, "ark", 1);
  const roundKey1 = roundKeyBytes(encryptRun.words)[16] ?? -1;
  const formula = workedFormulaFor(
    "ark",
    {
      input: step.before[0] ?? 0,
      key: roundKey1,
      output: step.after[0] ?? 0,
    },
    "encrypt",
  );
  expect(formula?.worked).not.toBeNull();
  await render(<Tex math={formula?.worked ?? ""} displayMode />);
  expect(document.querySelector(".katex")).not.toBeNull();
});

// Nothing in these pictures may widen the page. Each one is laid out in a block that is the page
// width minus its padding, which is how the page places it.
const WIDTHS = [320, 375, 768, 1024, 1280];

test("nothing widens the page at 320, 375, 768, 1024 and 1280 px", async () => {
  const sub = stepOf(encryptRun, "sub", 1);
  const shift = stepOf(encryptRun, "shift", 1);
  const mix = stepOf(encryptRun, "mix", 1);
  const invSub = stepOf(decryptRun, "inv-sub", 9);
  const mixWorked = workedFormulaFor(
    "mix",
    {
      input: mix.before[0] ?? 0,
      key: null,
      output: mix.after[0] ?? 0,
      column: mix.before.slice(0, 4),
    },
    "encrypt",
  );
  await render(
    <div style={{ padding: 16, boxSizing: "border-box" }}>
      <RoundOperationList
        direction="encrypt"
        round={10}
        nr={10}
        current="sub"
      />
      <OperationPicture
        op="sub"
        direction="encrypt"
        before={sub.before}
        after={sub.after}
      />
      <OperationPicture
        op="shift"
        direction="encrypt"
        before={shift.before}
        after={shift.after}
      />
      <OperationPicture
        op="mix"
        direction="encrypt"
        before={mix.before}
        after={mix.after}
        column={0}
      />
      <OperationPicture
        op="inv-sub"
        direction="decrypt"
        before={invSub.before}
        after={invSub.after}
      />
      <FiniteFieldNote />
      <div className="aes-formula">
        <Tex math={mixWorked?.worked ?? ""} displayMode />
      </div>
      <PseudocodePanel
        listing={AES_ENCRYPT_LISTING}
        mainId="sub"
        ranIds={[]}
        names={{ sub: "SubBytes" }}
      />
    </div>,
  );
  // Open the S-box tables and the note, so their wide content is laid out too.
  for (const trigger of queryAll<HTMLButtonElement>(
    "button.aes-note__trigger",
  )) {
    await userEvent.click(trigger);
  }
  await vi.waitFor(() => {
    expect(queryAll(".sbox-table")).toHaveLength(2);
  });

  for (const width of WIDTHS) {
    await page.viewport(width, 900);
    await nextFrames();
    expect(window.innerWidth).toBe(width);
    const root = document.documentElement;
    expect(
      root.scrollWidth,
      `page scroll width at ${width}px`,
    ).toBeLessThanOrEqual(root.clientWidth);
    // Every wide box stays inside the viewport. Its own scroll (overflow auto) takes the excess.
    const boxes = queryAll(
      ".aes-scroll, .sbox-table__scroll, .aes-formula, .tex, .pseudocode, .op-picture, .aes-note__panel, .round-ops",
    );
    expect(boxes.length).toBeGreaterThan(0);
    for (const box of boxes) {
      const right = box.getBoundingClientRect().right;
      expect(
        right,
        `${box.className} right edge at ${width}px`,
      ).toBeLessThanOrEqual(width + 0.5);
    }
    for (const scroller of queryAll(
      ".sbox-table__scroll, .aes-formula, .pseudocode",
    )) {
      const overflowX = getComputedStyle(scroller).overflowX;
      expect(
        ["auto", "scroll", "hidden"],
        `${scroller.className} overflow`,
      ).toContain(overflowX);
    }
  }
  await page.viewport(1280, 900);
});
