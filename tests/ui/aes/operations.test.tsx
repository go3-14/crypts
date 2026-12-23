import "../../../app/ui/tokens.css";
import "../../../app/ui/base.css";
import { expect, test, vi } from "vitest";
import { page, userEvent } from "vitest/browser";
import { render } from "vitest-browser-react";
import { AES_ENCRYPT_LISTING } from "../../../app/algorithms/aes/listing";
import {
  FINITE_FIELD_NOTE,
  PICTURE,
  ROUND_STRUCTURE_NOTE,
  hexByte,
} from "../../../app/algorithms/aes/copy";
import {
  mixMatrix,
  workedFormulaFor,
} from "../../../app/algorithms/aes/formula";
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
  invMixColumn,
  invSubByte,
  mixColumn,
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

// The cells of one part of a picture: the Start input list, or the grid in the before or after panel.
function partCells(part: "before" | "after" | "input"): HTMLElement[] {
  return part === "input"
    ? queryAll(`[data-grid="input"]`)
    : queryAll(`[data-part="${part}"] [role="gridcell"]`);
}

// The hex text of the value in each state cell of one grid, in index order, read from the page.
function gridValues(grid: "before" | "after" | "input"): (string | null)[] {
  const byIndex = new Map<number, string | null>();
  for (const cell of partCells(grid)) {
    const index = Number(cell.dataset.index);
    byIndex.set(
      index,
      cell.querySelector(".op-cell__value, .state-grid__value")?.textContent ??
        null,
    );
  }
  return Array.from({ length: 16 }, (_, index) => byIndex.get(index) ?? null);
}

// The indices of the cells in one part that match a selector.
function cellIndices(
  grid: "before" | "after" | "input",
  selector: string,
): number[] {
  const root =
    grid === "input"
      ? `[data-grid="input"]`
      : `[data-part="${grid}"] [role="gridcell"]`;
  return queryAll(`${root}${selector}`)
    .map((cell) => Number(cell.dataset.index))
    .sort((a, b) => a - b);
}

// The state indices where a shift wraps round. Before: the byte leaves from the wrapped end. After: the
// byte lands at the wrapped end. These are derived from the shift rule, not from the engine values.
// In decrypt the same bytes wrap the other way: the Before and After sets swap.
const ENCRYPT_WRAP_FROM = [1, 2, 3, 6, 7, 11];
const ENCRYPT_WRAP_TO = [7, 10, 11, 13, 14, 15];

async function nextFrames(): Promise<void> {
  await new Promise((resolve) => requestAnimationFrame(() => resolve(null)));
  await new Promise((resolve) => requestAnimationFrame(() => resolve(null)));
}

// The four products of one MixColumns output row, read from the engine: each coefficient times one
// input byte, with the column's other bytes set to zero.
function engineProducts(
  inverse: boolean,
  column: readonly number[],
  row: number,
): number[] {
  const fn = inverse ? invMixColumn : mixColumn;
  return column.map((value, col) => {
    const unit = new Uint8Array(4);
    unit[col] = value;
    return fn(unit)[row] ?? -1;
  });
}

// The expected "02·d4 ⊕ 03·bf ⊕ 01·5d ⊕ 01·30 = 04" and "b3 ⊕ da ⊕ 5d ⊕ 30 = 04" lines for one row.
function expectedRowLines(
  inverse: boolean,
  column: readonly number[],
  row: number,
): { sum: string; products: string } {
  const fn = inverse ? invMixColumn : mixColumn;
  const out = hexByte(fn(Uint8Array.from(column))[row] ?? -1);
  const coefficients = mixMatrix(inverse)[row] ?? [];
  const sum = column
    .map(
      (value, col) => `${hexByte(coefficients[col] ?? -1)}·${hexByte(value)}`,
    )
    .join(" ⊕ ");
  const products = engineProducts(inverse, column, row)
    .map((product) => hexByte(product))
    .join(" ⊕ ");
  return { sum: `${sum} = ${out}`, products: `${products} = ${out}` };
}

function rowLinesOnPage(): { sum: string; products: string }[] {
  return queryAll(".op-mix__row").map((row) => ({
    sum: row.querySelector(".op-mix__sum")?.textContent ?? "",
    products: row.querySelector(".op-mix__products")?.textContent ?? "",
  }));
}

test("dashed No MixColumns in round 10 box and three items", async () => {
  await render(<RoundOperationList direction="encrypt" round={10} nr={10} />);
  const items = queryAll(".round-ops__item");
  expect(items.map((item) => item.textContent)).toEqual([
    "SubBytes",
    "ShiftRows",
    "AddRoundKey",
  ]);
  expect(textOf(".round-ops__missing")).toBe("No MixColumns in round 10");
});

test("round 1 lists four operations", async () => {
  await render(<RoundOperationList direction="encrypt" round={1} nr={10} />);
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
  expect(textOf(".round-ops__missing")).toBe("No InvMixColumns in round 0");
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

test("start picture labels", async () => {
  await render(
    <OperationPicture
      op="load"
      direction="encrypt"
      before={Array.from(BLOCK)}
      after={Array.from(BLOCK)}
    />,
  );
  // Input bytes, then the arrow, what happens, then the state after, in that reading order.
  const names = queryAll(".op-stage__name").map((name) => name.textContent);
  expect(names).toEqual(["Input bytes, in order", "State after Start"]);
  const before = query('[data-part="before"]');
  const happens = query(".op-stage__happens");
  const after = query('[data-part="after"]');
  expect(
    before.compareDocumentPosition(happens) & Node.DOCUMENT_POSITION_FOLLOWING,
  ).toBeTruthy();
  expect(
    happens.compareDocumentPosition(after) & Node.DOCUMENT_POSITION_FOLLOWING,
  ).toBeTruthy();
  expect(happens.textContent).toBe(
    "The 16 input bytes are loaded into the state, one column at a time.",
  );
  expect(queryAll(".op-picture__note").map((note) => note.textContent)).toEqual(
    [PICTURE.start, PICTURE.startExample(0)],
  );

  // The 16 input bytes in order, each with its index.
  const inputIndices = queryAll('[data-grid="input"]').map((cell) =>
    Number(cell.dataset.index),
  );
  expect(inputIndices).toEqual(Array.from({ length: 16 }, (_, i) => i));
  expect(gridValues("input")).toEqual(Array.from(BLOCK, (v) => hexByte(v)));

  // The 4 by 4 state they fill: each cell holds its value and its small index.
  expect(gridValues("after")).toEqual(Array.from(BLOCK, (v) => hexByte(v)));
  // The After state has the same heading and grid look as the operation pairs: the state marker, the
  // state role and no panel frame of its own.
  expect(query('[data-part="after"] .ba-pair__marker').textContent).toBe(
    "\u25a1",
  );
  expect(query('[data-part="after"] .state-grid--state')).toBeTruthy();
  const indexText = queryAll('[data-part="after"] .state-grid__index').map(
    (cell) => cell.textContent,
  );
  // The grid is drawn row by row, so the indices read 0, 4, 8, 12 across the first row.
  expect(indexText).toEqual(
    [0, 1, 2, 3].flatMap((row) =>
      [0, 1, 2, 3].map((col) => String(row + 4 * col)),
    ),
  );
  // Column 0 is the example column, marked in the state and in the input.
  expect(cellIndices("after", '[data-marked="true"]')).toEqual([0, 1, 2, 3]);
  expect(cellIndices("input", '[data-role="mark"]')).toEqual([0, 1, 2, 3]);
});

test("SubBytes picture label", async () => {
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
  // The chain: the input, its two digits, then the result.
  const chips = queryAll(".op-chain .op-chip").map((chip) => chip.textContent);
  expect(chips).toEqual(["Input 19", "1 is the row", "9 is the column"]);
  expect(queryAll(".op-chip").at(-1)?.textContent).toBe("Result d4");

  // The before and after values come from the engine.
  expect(gridValues("before")).toEqual(
    Array.from(step.before, (v) => hexByte(v)),
  );
  expect(gridValues("after")).toEqual(
    Array.from(step.after, (v) => hexByte(v)),
  );
  // The input byte and the result are marked, with a tag, not colour alone.
  const inputCell = query(
    '[data-part="before"] [role="gridcell"][data-index="0"]',
  );
  const resultCell = query(
    '[data-part="after"] [role="gridcell"][data-index="0"]',
  );
  expect(inputCell.textContent).toContain("input");
  expect(resultCell.textContent).toContain("result");

  // The S-box row for the high digit 1, with headers 0 to f and the cell for column 9 marked.
  const heads = queryAll(".sbox-row__head").map((head) => head.textContent);
  expect(heads).toEqual(Array.from("0123456789abcdef"));
  const cells = queryAll(".sbox-row__cell");
  expect(cells.map((cell) => cell.textContent)).toEqual(
    Array.from({ length: 16 }, (_, low) => hexByte(subByte(0x10 + low))),
  );
  const marked = query(".sbox-row__cell--mark");
  expect(marked.textContent).toBe("d4");
  expect(marked.dataset.column).toBe("9");
  expect(textOf(".sbox-row__head--mark")).toBe("9");
});

test("S-box collapsible closed by default", async () => {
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
  // The current row header, column header and cell are marked in the full table.
  expect(query("tbody th.sbox-table__mark").textContent).toBe("1");
  expect(query("tbody th.sbox-table__mark").dataset.row).toBe("1");
  expect(query("thead th.sbox-table__mark").textContent).toBe("9");
  const cell = query("td.sbox-table__cell");
  expect(cell.textContent).toBe("d4");
  expect(cell.dataset.row).toBe("1");
  expect(cell.dataset.column).toBe("9");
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
  expect(gridValues("before")).toEqual(
    Array.from(step.before, (v) => hexByte(v)),
  );
  expect(gridValues("after")).toEqual(
    Array.from(step.after, (v) => hexByte(v)),
  );
  expect(textOf(".op-stage__happens")).toBe(
    "Each byte is replaced by its inverse S-box value.",
  );
});

test("ShiftRows labels", async () => {
  const step = stepOf(encryptRun, "shift", 1);
  await render(
    <OperationPicture
      op="shift"
      direction="encrypt"
      before={step.before}
      after={step.after}
    />,
  );
  expect(textOf(".op-stage__happens")).toBe(
    "Row 0 stays. Row 1 shifts 1 byte left, row 2 shifts 2 bytes left, row 3 shifts 3 bytes left.",
  );
  // Two 4 by 4 grids with row labels, not four strips.
  expect(queryAll(".state-grid")).toHaveLength(2);
  expect(
    queryAll(
      '[data-part="before"] .state-grid__row:not(.state-grid__row--head)',
    ),
  ).toHaveLength(4);
  expect(
    queryAll(
      '[data-part="before"] .state-grid__row:not(.state-grid__row--head) .state-grid__axis',
    ).map((label) => label.textContent),
  ).toEqual(["Row 0", "Row 1", "Row 2", "Row 3"]);
  // Both grids hold the engine values at every index.
  expect(gridValues("before")).toEqual(
    Array.from(step.before, (v) => hexByte(v)),
  );
  expect(gridValues("after")).toEqual(
    Array.from(step.after, (v) => hexByte(v)),
  );
  // The wrapping bytes are marked in Before and in After, by the outline and a tag.
  expect(cellIndices("before", '[data-wraps="true"]')).toEqual(
    ENCRYPT_WRAP_FROM,
  );
  expect(cellIndices("after", '[data-wraps="true"]')).toEqual(ENCRYPT_WRAP_TO);
  for (const cell of queryAll('[data-wraps="true"]')) {
    expect(cell.textContent).toContain("wraps");
  }
  expect(textOf(".op-legend")).toContain("Dashed outline, tag wraps");
});

test("the decrypt ShiftRows picture says right and marks the wrapping bytes", async () => {
  const step = stepOf(decryptRun, "inv-shift", 9);
  await render(
    <OperationPicture
      op="inv-shift"
      direction="decrypt"
      before={step.before}
      after={step.after}
    />,
  );
  expect(textOf(".op-stage__happens")).toBe(
    "Row 0 stays. Row 1 shifts 1 byte right, row 2 shifts 2 bytes right, row 3 shifts 3 bytes right.",
  );
  expect(gridValues("before")).toEqual(
    Array.from(step.before, (v) => hexByte(v)),
  );
  expect(gridValues("after")).toEqual(
    Array.from(step.after, (v) => hexByte(v)),
  );
  expect(cellIndices("before", '[data-wraps="true"]')).toEqual(ENCRYPT_WRAP_TO);
  expect(cellIndices("after", '[data-wraps="true"]')).toEqual(
    ENCRYPT_WRAP_FROM,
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
  // The source is marked in Before and the target in After, each with a tag.
  expect(cellIndices("before", '[data-marked="true"]')).toEqual([9]);
  expect(cellIndices("after", '[data-marked="true"]')).toEqual([5]);
  expect(
    query('[data-part="before"] [role="gridcell"][data-marked="true"]')
      .textContent,
  ).toContain("from");
  expect(
    query('[data-part="after"] [role="gridcell"][data-marked="true"]')
      .textContent,
  ).toContain("to");
  expect(
    query(
      '[data-part="before"] [role="gridcell"][data-marked="true"] .state-grid__value',
    ).textContent,
  ).toBe(hexByte(step.before[9] ?? -1));
  expect(
    query(
      '[data-part="after"] [role="gridcell"][data-marked="true"] .state-grid__value',
    ).textContent,
  ).toBe(hexByte(step.after[5] ?? -1));
  expect(step.after[5]).toBe(step.before[9]);
  expect(textOf(".op-picture__note")).toBe("Byte 5 takes the value of byte 9.");
});

test("MixColumns before and after text", async () => {
  const step = stepOf(encryptRun, "mix", 1);
  await render(
    <OperationPicture
      op="mix"
      direction="encrypt"
      before={step.before}
      after={step.after}
      byteIndex={0}
    />,
  );
  expect(textOf(".op-picture__note")).toBe(
    "Column 0 before: d4 bf 5d 30. After: 04 66 81 e5.",
  );
  // The Before and After stage panels, and the Before and After labels over the column values.
  expect(query('[data-part="before"] .op-stage__name').textContent).toBe(
    "Before MixColumns",
  );
  expect(query('[data-part="after"] .op-stage__name').textContent).toBe(
    "After MixColumns",
  );
  expect(
    queryAll(".op-mix__column .op-stage__name").map((name) => name.textContent),
  ).toEqual(["Column before", "Column after"]);
  const matrix = queryAll(".op-picture__matrix tr").map((row) =>
    Array.from(row.querySelectorAll("td")).map((cell) => cell.textContent),
  );
  expect(matrix[0]).toEqual(["02", "03", "01", "01"]);
  expect(matrix[3]).toEqual(["03", "01", "01", "02"]);
});

test("MixColumns shows the four lines per output byte: row 0 open, rows 1 to 3 closed", async () => {
  const step = stepOf(encryptRun, "mix", 1);
  const column = step.before.slice(0, 4);
  await render(
    <OperationPicture
      op="mix"
      direction="encrypt"
      before={step.before}
      after={step.after}
      byteIndex={0}
    />,
  );
  // Row 0 is open: its sum and its four products, in the same words as the engine.
  expect(rowLinesOnPage()).toEqual([
    {
      sum: "02·d4 ⊕ 03·bf ⊕ 01·5d ⊕ 01·30 = 04",
      products: "b3 ⊕ da ⊕ 5d ⊕ 30 = 04",
    },
  ]);
  expect(rowLinesOnPage()).toEqual([expectedRowLines(false, column, 0)]);

  // Rows 1 to 3 are in a closed Collapsible.
  const trigger = page.getByRole("button", {
    name: "Show the other three rows",
  });
  await expect.element(trigger).toBeVisible();
  expect(trigger.element().getAttribute("aria-expanded")).toBe("false");
  await userEvent.click(trigger);
  await vi.waitFor(() => {
    expect(queryAll(".op-mix__row")).toHaveLength(4);
  });
  const expected = [0, 1, 2, 3].map((row) =>
    expectedRowLines(false, column, row),
  );
  expect(rowLinesOnPage()).toEqual(expected);
  // Each output byte is the engine's mixColumn value for that row.
  const out = mixColumn(Uint8Array.from(column));
  expect(expected.map((line) => line.sum.slice(-2))).toEqual(
    Array.from(out, (v) => hexByte(v)),
  );
  // Each line has four terms.
  for (const line of rowLinesOnPage()) {
    expect(line.sum.split(" = ")[0]?.split(" ⊕ ")).toHaveLength(4);
    expect(line.products.split(" = ")[0]?.split(" ⊕ ")).toHaveLength(4);
  }
});

test("the InvMixColumns picture uses the inverse matrix", async () => {
  const step = stepOf(decryptRun, "inv-mix", 9);
  await render(
    <OperationPicture
      op="inv-mix"
      direction="decrypt"
      before={step.before}
      after={step.after}
      byteIndex={0}
    />,
  );
  const matrix = queryAll(".op-picture__matrix tr").map((row) =>
    Array.from(row.querySelectorAll("td")).map((cell) => cell.textContent),
  );
  expect(matrix[0]).toEqual(["0e", "0b", "0d", "09"]);
  expect(textOf(".op-picture__title")).toBe("InvMixColumns");
  expect(textOf(".op-picture__note")).toBe(
    `Column 0 before: ${step.before
      .slice(0, 4)
      .map((v) => hexByte(v))
      .join(" ")}. After: ${step.after
      .slice(0, 4)
      .map((v) => hexByte(v))
      .join(" ")}.`,
  );
  const column = step.before.slice(0, 4);
  expect(rowLinesOnPage()).toEqual([expectedRowLines(true, column, 0)]);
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
  expect(document.querySelector(".sbox-row")).toBeNull();
});

test("FiniteFieldNote closed by default", async () => {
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

test("RoundStructureNote closed by default", async () => {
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

test("the [d4] result fits its cell at 320 px", async () => {
  await page.viewport(320, 900);
  const step = stepOf(encryptRun, "sub", 1);
  await render(
    <OperationPicture
      op="sub"
      direction="encrypt"
      before={step.before}
      after={step.after}
    />,
  );
  await nextFrames();
  expect(window.innerWidth).toBe(320);
  // The marked cell is the d4 in the S-box row. Its box clips at its own edge, so a value that is wider
  // than the box shows as scrollWidth above clientWidth. Every cell and every state value must fit.
  const marked = query<HTMLElement>(".sbox-row__cell--mark");
  expect(marked.textContent).toBe("d4");
  expect(marked.scrollWidth, "d4 in the S-box row").toBeLessThanOrEqual(
    marked.clientWidth,
  );
  for (const cell of queryAll<HTMLElement>(".sbox-row__cell")) {
    expect(
      cell.scrollWidth,
      `S-box cell ${cell.textContent}`,
    ).toBeLessThanOrEqual(cell.clientWidth);
    expect(cell.getBoundingClientRect().right).toBeLessThanOrEqual(320.5);
  }
  for (const cell of queryAll<HTMLElement>(".op-cell, .state-grid__cell")) {
    expect(
      cell.scrollWidth,
      `state cell ${cell.textContent}`,
    ).toBeLessThanOrEqual(cell.clientWidth);
  }
  await page.viewport(1280, 900);
});

test("the wraps tag and the index stay inside their cell, clear of the dashed outline, at 320 px", async () => {
  await page.viewport(320, 900);
  const step = stepOf(encryptRun, "shift", 1);
  await render(
    <OperationPicture
      op="shift"
      direction="encrypt"
      before={step.before}
      after={step.after}
    />,
  );
  await nextFrames();
  expect(queryAll('[data-wraps="true"]').length).toBeGreaterThan(0);
  // Every text box of a cell (index, value and tags) sits at least 4px inside the cell, which keeps it
  // clear of the 2px dashed outline drawn 2px inside the cell edge.
  for (const cell of queryAll<HTMLElement>(".state-grid__cell")) {
    const box = cell.getBoundingClientRect();
    const label = cell.getAttribute("aria-label");
    for (const child of Array.from(cell.children) as HTMLElement[]) {
      const inner = child.getBoundingClientRect();
      expect(
        inner.left,
        `${child.className} in ${label}`,
      ).toBeGreaterThanOrEqual(box.left + 4);
      expect(inner.right, `${child.className} in ${label}`).toBeLessThanOrEqual(
        box.right - 4,
      );
      expect(
        inner.top,
        `${child.className} in ${label}`,
      ).toBeGreaterThanOrEqual(box.top + 4);
      expect(
        inner.bottom,
        `${child.className} in ${label}`,
      ).toBeLessThanOrEqual(box.bottom - 4);
    }
  }
  await page.viewport(1280, 900);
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
        byteIndex={0}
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
  // Open the S-box tables, the MixColumns rows and the note, so their wide content is laid out too.
  for (const trigger of queryAll<HTMLButtonElement>(
    "button.aes-note__trigger",
  )) {
    await userEvent.click(trigger);
  }
  await vi.waitFor(() => {
    expect(queryAll(".sbox-table")).toHaveLength(2);
    expect(queryAll(".op-mix__row")).toHaveLength(4);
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
      ".aes-scroll, .sbox-table__scroll, .aes-formula, .tex, .pseudocode, .op-picture, .op-stage__panel, .state-grid, .op-mix, .aes-note__panel, .round-ops, .sbox-row",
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
      ".sbox-table__scroll, .aes-formula, .pseudocode, .state-grid",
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

// Each grid of an operation picture, including the ones with axis labels, fits the panel's content box.
test("every grid of an operation picture fits the panel's content box at 320 and 375 px", async () => {
  const sub = stepOf(encryptRun, "sub", 1);
  const shift = stepOf(encryptRun, "shift", 1);
  const mix = stepOf(encryptRun, "mix", 1);
  const cases = [
    { op: "load", before: Array.from(BLOCK), after: Array.from(BLOCK) },
    { op: "sub", before: sub.before, after: sub.after },
    { op: "shift", before: shift.before, after: shift.after },
    { op: "mix", before: mix.before, after: mix.after },
  ];
  for (const width of [320, 375]) {
    await page.viewport(width, 900);
    for (const item of cases) {
      const screen = await render(
        <div style={{ padding: 16, boxSizing: "border-box" }}>
          <OperationPicture
            op={item.op}
            direction="encrypt"
            before={item.before}
            after={item.after}
            byteIndex={5}
          />
        </div>,
      );
      const panel = document.querySelector<HTMLElement>(".op-picture");
      expect(panel, `${item.op} picture at ${width}px`).not.toBeNull();
      const style = getComputedStyle(panel as HTMLElement);
      const panelBox = (panel as HTMLElement).getBoundingClientRect();
      const contentRight =
        panelBox.right -
        parseFloat(style.borderRightWidth) -
        parseFloat(style.paddingRight);
      const grids = document.querySelectorAll<HTMLElement>(
        ".op-picture .state-grid",
      );
      expect(grids.length, `${item.op} grids at ${width}px`).toBeGreaterThan(0);
      for (const grid of grids) {
        expect(
          grid.getBoundingClientRect().right,
          `${item.op} grid right edge at ${width}px`,
        ).toBeLessThanOrEqual(contentRight + 0.5);
        // No cell is clipped inside the grid's own scroll box.
        expect(
          grid.scrollWidth,
          `${item.op} grid content width at ${width}px`,
        ).toBeLessThanOrEqual(grid.clientWidth + 0.5);
      }
      await screen.unmount();
    }
  }
  await page.viewport(1280, 900);
});
