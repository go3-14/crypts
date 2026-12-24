import { expect, test } from "vitest";
import { page } from "vitest/browser";
import { render } from "vitest-browser-react";
import { MemoryRouter } from "react-router";
import AffinePage from "../../app/algorithms/affine/page";
import { MappingPicture } from "../../app/algorithms/affine/ui/MappingPicture";
import { mappingLines } from "../../app/engine/affine";

// The page is mounted directly, not through the cipher route, so the catalogue flag for affine stays
// off and the test still reaches the page. The route is what the flag controls.
async function renderPage() {
  await render(
    <MemoryRouter initialEntries={["/ciphers/affine"]}>
      <AffinePage />
    </MemoryRouter>,
  );
}

function targetsFor(a: number, b: number): number[] {
  return mappingLines(a, b).pairs.map((pair) => pair.cipherIndex);
}

test("the key area has two number fields, a and b, with the working example values 5 and 8", async () => {
  await renderPage();
  const aField = document.getElementById(
    Array.from(document.querySelectorAll("label")).find(
      (label) => label.textContent === "a (multiplier)",
    )?.htmlFor ?? "",
  );
  const bField = document.getElementById(
    Array.from(document.querySelectorAll("label")).find(
      (label) => label.textContent === "b (shift)",
    )?.htmlFor ?? "",
  );
  expect(aField).toBeInstanceOf(HTMLInputElement);
  expect(bField).toBeInstanceOf(HTMLInputElement);
  expect((aField as HTMLInputElement).value).toBe("5");
  expect((bField as HTMLInputElement).value).toBe("8");
  // Both fields sit in a number field root, the Base UI control with the 0 to 25 range.
  expect(aField?.closest(".affine-key__number")).not.toBeNull();
  expect(bField?.closest(".affine-key__number")).not.toBeNull();
});

test("the picture draws 26 plaintext lines for a = 5 and b = 8, with no collision marker", async () => {
  await renderPage();
  const wide = document.querySelector('[data-variant="wide"]');
  expect(wide).not.toBeNull();
  expect(wide?.querySelectorAll("line").length).toBe(26);
  expect(
    document.querySelectorAll(".mapping-picture__line--colliding").length,
  ).toBe(0);
  expect(document.querySelectorAll(".mapping-picture__tag").length).toBe(0);
});

test("for a = 2 the picture marks the cipher letter A as colliding, with a dashed outline and a tag", async () => {
  await render(
    <MappingPicture
      targets={targetsFor(2, 0)}
      colliding={[0]}
      summary="Mapping for a = 2 and b = 0. Two plaintext letters reach A."
      caption={<p>A and N both become A.</p>}
    />,
  );
  const collidingA = document.querySelector(
    '[data-variant="wide"] .mapping-picture__cell--colliding text',
  );
  expect(collidingA?.textContent).toBe("A");
  const tags = Array.from(
    document.querySelectorAll(".mapping-picture__tag"),
  ).map((tag) => tag.textContent);
  expect(tags).toContain("A: 2 letters map here");
  expect(
    Array.from(document.querySelectorAll(".mapping-picture__line--colliding"))
      .length,
  ).toBeGreaterThan(0);
});

test("the picture has a visually hidden text summary that names the invertible state", async () => {
  await renderPage();
  const summary = document.querySelector("figcaption");
  expect(summary).not.toBeNull();
  expect(summary?.textContent).toContain("a = 5 and b = 8");
  expect(summary?.textContent).toContain("can be undone");
});

test("the page frame has the four sections in order, Overview, How it works, What it leaks and How it breaks", async () => {
  await renderPage();
  const headings = Array.from(
    document.querySelectorAll("section.page-section > h2"),
  ).map((heading) => heading.textContent?.trim());
  expect(headings).toEqual([
    "Overview",
    "How it works",
    "What it leaks",
    "How it breaks",
  ]);
  // The route draws the title and the page body, so the page itself draws no h1.
  expect(document.querySelectorAll("h1")).toHaveLength(0);
});

test("with a valid key the picture has its caption, a role marker on each row label, and the text list in the page", async () => {
  await renderPage();
  await expect
    .element(
      page.getByText(
        "Each letter x in the top row joins a x + b (mod 26) in the bottom row.",
      ),
    )
    .toBeVisible();
  const labels = Array.from(
    document.querySelectorAll('[data-variant="wide"] .mapping-picture__label'),
    (label) => label.textContent,
  );
  expect(labels).toEqual(["● Plaintext alphabet", "▲ Ciphertext alphabet"]);
  // The list is in the page while its note is closed.
  expect(
    document.querySelectorAll(".affine-mapping-text__list li"),
  ).toHaveLength(26);
});
