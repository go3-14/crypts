import { expect, test } from "vitest";
import { page } from "vitest/browser";
import { render } from "vitest-browser-react";
import { AlgorithmBody } from "../../app/ui/algorithm/AlgorithmPage";
import { SectionNav } from "../../app/ui/algorithm/SectionNav";

const SECTIONS = [
  { id: "overview", label: "Overview" },
  { id: "how-it-works", label: "How it works" },
  { id: "what-it-leaks", label: "What it leaks" },
  { id: "how-it-breaks", label: "How it breaks" },
];

function SectionedPage() {
  return (
    <AlgorithmBody>
      <SectionNav sections={SECTIONS} />
      {SECTIONS.map((section) => (
        <div key={section.id} id={section.id} style={{ height: "1200px" }}>
          {section.label}
        </div>
      ))}
    </AlgorithmBody>
  );
}

function topOf(id: string): number {
  const el = document.getElementById(id);
  if (!el) throw new Error(`missing section ${id}`);
  return el.getBoundingClientRect().top;
}

// The scroll handler runs in the frame after the scroll event, and it schedules its own frame
// for the update. Two frames let that update run before the test reads the active item.
function nextFrame(): Promise<void> {
  return new Promise((resolve) => {
    requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
  });
}

test.beforeEach(async () => {
  await page.viewport(1280, 800);
  // Every test shares one document. The previous test leaves the window scrolled into its
  // sections, and whether the browser clamps that offset before the next render depends on
  // timing. A page that opens scrolled down reads a different active item at mount, so each
  // test starts at the top and waits for the scroll to land there.
  window.scrollTo(0, 0);
  await expect.poll(() => window.scrollY).toBe(0);
});

test("clicking What it leaks scrolls it to the margin and marks the button active", async () => {
  await render(<SectionedPage />);
  const button = page.getByRole("button", { name: "What it leaks" });
  await button.click();
  await expect.element(button).toHaveAttribute("aria-current", "true");
  await expect
    .poll(() => Math.abs(topOf("what-it-leaks") - 120), { timeout: 4000 })
    .toBeLessThanOrEqual(2);
});

test("scrolling so How it works is under the margin makes it the active item", async () => {
  await render(<SectionedPage />);
  await expect
    .element(page.getByRole("button", { name: "Overview" }))
    .toHaveAttribute("aria-current", "true");

  window.scrollTo(0, window.scrollY + topOf("how-it-works") - 125);
  await nextFrame();
  await expect
    .element(page.getByRole("button", { name: "Overview" }))
    .toHaveAttribute("aria-current", "true");

  window.scrollTo(0, window.scrollY + topOf("how-it-works") - 115);
  await expect
    .element(page.getByRole("button", { name: "How it works" }))
    .toHaveAttribute("aria-current", "true");
});

test("clicking a section button never changes the location hash", async () => {
  await render(<SectionedPage />);
  const before = window.location.hash;
  await page.getByRole("button", { name: "How it breaks" }).click();
  await expect
    .poll(() => Math.abs(topOf("how-it-breaks") - 120), { timeout: 4000 })
    .toBeLessThanOrEqual(2);
  await page.getByRole("button", { name: "How it works" }).click();
  await expect
    .element(page.getByRole("button", { name: "How it works" }))
    .toHaveAttribute("aria-current", "true");
  await expect.poll(() => window.location.hash).toBe(before);
});
