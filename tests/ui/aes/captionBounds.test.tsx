import "../../../app/ui/tokens.css";
import "../../../app/ui/base.css";
import { expect, test } from "vitest";
import { page } from "vitest/browser";
import { render } from "vitest-browser-react";
import AesPage from "../../../app/algorithms/aes/page";
import { MemoryRouter } from "react-router";

// The page sits inside a router, as it does on the site.
function PageInRouter() {
  return (
    <MemoryRouter>
      <AesPage />
    </MemoryRouter>
  );
}

// The header line of the cipher player, as two spans: the operation name and "Step n of total".
function headerSpans(): string[] {
  const header = document.querySelector(".player-header");
  return Array.from(header?.querySelectorAll("span") ?? []).map((span) =>
    (span.textContent ?? "").trim(),
  );
}

function cipherButton(name: string) {
  return page.getByRole("button", { name, exact: true }).first();
}

// The boxes that hold text and grids in the operation pictures. The check is over every child of each
// of them, so a caption, its neighbours and the state grids are all measured.
const CONTAINERS = [
  ".aes-page .op-picture__body",
  ".aes-page .op-stage",
  ".aes-page .ba-pair__side",
  ".aes-page .op-legend",
];

// Returns one message for every child that runs past the right edge of its container, measured on the
// text itself (a range), so text that overflows a box is seen, not only the box.
function overflowingChildren(): string[] {
  const problems: string[] = [];
  const seen = new Set<Element>();
  for (const container of CONTAINERS) {
    for (const parent of document.querySelectorAll(container)) {
      for (const child of Array.from(parent.children)) {
        if (seen.has(child)) continue;
        seen.add(child);
        const box = parent.getBoundingClientRect();
        const range = document.createRange();
        range.selectNodeContents(child);
        const rects = [
          ...Array.from(range.getClientRects()),
          child.getBoundingClientRect(),
        ];
        const right = Math.max(...rects.map((rect) => rect.right));
        if (right > box.right + 0.5) {
          const label = (child.textContent ?? "").trim().slice(0, 48);
          problems.push(
            `"${label}" ends ${Math.round(right - box.right)} px past its container (${Math.round(window.innerWidth)} px viewport)`,
          );
        }
      }
    }
  }
  return problems;
}

// Each caption, note and legend line is also measured against its whole operation picture, which is the
// panel the learner reads it in.
function overflowingCaptions(): string[] {
  const problems: string[] = [];
  const captions = document.querySelectorAll(
    ".aes-page .op-picture__note, .aes-page .op-legend p, .aes-page .op-stage__happens",
  );
  for (const caption of Array.from(captions)) {
    const panel = caption.closest(".op-picture");
    if (panel === null) continue;
    const range = document.createRange();
    range.selectNodeContents(caption);
    const rects = [
      ...Array.from(range.getClientRects()),
      caption.getBoundingClientRect(),
    ];
    const right = Math.max(...rects.map((rect) => rect.right));
    const box = panel.getBoundingClientRect();
    if (right > box.right + 0.5) {
      problems.push(
        `caption "${(caption.textContent ?? "").trim().slice(0, 48)}" ends ${Math.round(right - box.right)} px past its picture (${Math.round(window.innerWidth)} px viewport)`,
      );
    }
  }
  return problems;
}

function captionCount(): number {
  return CONTAINERS.reduce(
    (total, container) =>
      total +
      Array.from(document.querySelectorAll(container)).reduce(
        (sum, parent) => sum + parent.children.length,
        0,
      ),
    0,
  );
}

// Steps from step 0 to the last step of the current mode, checking every operation picture on the way.
async function checkEveryStep(): Promise<{
  problems: string[];
  checked: number;
}> {
  const problems: string[] = [];
  let checked = 0;
  await expect.poll(() => headerSpans()[1]).toMatch(/^Step 0 of \d+$/);
  const total = Number(/of (\d+)$/.exec(headerSpans()[1] ?? "")?.[1]);
  for (let step = 0; step <= total; step++) {
    await expect.poll(() => headerSpans()[1]).toBe(`Step ${step} of ${total}`);
    checked += captionCount();
    problems.push(
      ...overflowingChildren().map((text) => `step ${step}: ${text}`),
      ...overflowingCaptions().map((text) => `step ${step}: ${text}`),
    );
    if (step < total) await cipherButton("Step forward").click();
  }
  return { problems, checked };
}

const WIDTHS = [320, 375, 768, 1024, 1280, 1440] as const;

for (const width of WIDTHS) {
  test(`at ${width} px, in encrypt, every caption and note stays inside its panel at every step`, async () => {
    await page.viewport(width, 900);
    await render(<PageInRouter />);
    const { problems, checked } = await checkEveryStep();
    expect(checked, "children measured").toBeGreaterThan(0);
    expect(problems).toEqual([]);
  }, 180_000);

  test(`at ${width} px, in decrypt, every caption and note stays inside its panel at every step`, async () => {
    await page.viewport(width, 900);
    await render(<PageInRouter />);
    await cipherButton("Decrypt").click();
    const { problems, checked } = await checkEveryStep();
    expect(checked, "children measured").toBeGreaterThan(0);
    expect(problems).toEqual([]);
  }, 180_000);
}
