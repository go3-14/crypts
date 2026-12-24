import "../../app/ui/tokens.css";
import "../../app/ui/base.css";
import { describe, expect, it } from "vitest";
import { page } from "vitest/browser";
import { render } from "vitest-browser-react";
import { MemoryRouter } from "react-router";
import AtbashPage from "../../app/algorithms/atbash/page";

// The Atbash page is mounted directly, not through the cipher route, so the catalogue flag for atbash stays
// off and the test still reaches the page. The route is what the flag controls.
async function renderPage() {
  await render(
    <MemoryRouter initialEntries={["/ciphers/atbash"]}>
      <AtbashPage />
    </MemoryRouter>,
  );
}

function wideRoot(): Element {
  const root = document.querySelector('[data-variant="wide"]');
  if (root === null) throw new Error("the wide picture is not drawn");
  return root;
}

function cipherLetters(root: Element): string[] {
  return Array.from(
    root.querySelectorAll(".mapping-picture__cell--cipher text"),
  ).map((text) => text.textContent ?? "");
}

describe("Atbash page: the short frame", () => {
  it("has four sections in order, with the affine frame's names", async () => {
    await renderPage();
    const headings = Array.from(
      document.querySelectorAll(".page-section > h2"),
    ).map((heading) => heading.textContent);
    expect(headings).toEqual([
      "Overview",
      "How it works",
      "What it leaks",
      "How it breaks",
    ]);
  });

  it("shows the fixed mapping, with no key field and the wording No key. The mapping is fixed.", async () => {
    await renderPage();
    await expect
      .element(page.getByText("No key. The mapping is fixed.").first())
      .toBeVisible();
    expect(document.querySelectorAll('input[type="number"]').length).toBe(0);
    expect(document.getElementById("key-input")).toBeNull();
    expect(document.querySelector(".affine-key")).toBeNull();
  });

  it("states the formula, the key rule and the security status from the manifest", async () => {
    await renderPage();
    const facts = document.querySelector("dl.facts");
    expect(facts?.textContent).toContain("None. The mapping is fixed.");
    expect(facts?.textContent).toContain("Broken");
    expect(facts?.textContent).toContain("Not applicable");
  });

  it("names no success rate, because the break is recognition and not a search", async () => {
    await renderPage();
    expect(document.body.textContent ?? "").not.toMatch(/success rate/i);
  });
});

describe("Atbash page: the reversed picture", () => {
  it("writes the cipher row Z to A and draws the mirror lines straight down", async () => {
    await renderPage();
    const wide = wideRoot();
    expect(cipherLetters(wide)).toEqual("ZYXWVUTSRQPONMLKJIHGFEDCBA".split(""));
    const lines = Array.from(wide.querySelectorAll("line"));
    expect(lines.length).toBe(26);
    for (const line of lines) {
      expect(line.getAttribute("x1")).toBe(line.getAttribute("x2"));
      expect(line.classList.contains("mapping-picture__line--state")).toBe(
        true,
      );
    }
  });

  it("gives the caption that says there is no key to change", async () => {
    await renderPage();
    await expect
      .element(
        page
          .getByText(
            "The mirror rule: A is paired with Z, B with Y, and so on. There is no key to change.",
          )
          .first(),
      )
      .toBeVisible();
  });
});

describe("Atbash page: the player", () => {
  it("outlines the first letter I and its mirror R after one step, with the header counting the letter", async () => {
    await renderPage();
    await page.getByRole("button", { name: "Step forward" }).click();
    await expect.element(page.getByText(/letter 1 of/).first()).toBeVisible();
    const wide = wideRoot();
    const rCell = Array.from(
      wide.querySelectorAll(".mapping-picture__cell--cipher"),
    ).find((group) => group.textContent === "R");
    expect(rCell?.classList.contains("mapping-picture__cell--current")).toBe(
      true,
    );
    const iCell = Array.from(
      wide.querySelectorAll(".mapping-picture__cell--plain"),
    ).find((group) => group.textContent === "I");
    expect(iCell?.classList.contains("mapping-picture__cell--current")).toBe(
      true,
    );
  });
});

describe("Atbash page: the link to the affine page and the break", () => {
  it("links to the affine page under the picture", async () => {
    await renderPage();
    const link = page.getByRole("link", {
      name: "Open the affine page with a = 25 and b = 25.",
    });
    await expect.element(link).toBeVisible();
    const href = document
      .querySelector("a[href*='/ciphers/affine']")
      ?.getAttribute("href");
    expect(href).toContain("/ciphers/affine");
  });

  it("has the two attack rows with their anchors, and the live demo wrapper in the markup before a run", async () => {
    await renderPage();
    expect(document.getElementById("attack-mirror")).not.toBeNull();
    expect(document.getElementById("attack-frequency")).not.toBeNull();
    const demo = document.getElementById("demo-frequency");
    expect(demo).not.toBeNull();
    expect(demo?.querySelector("svg")).not.toBeNull();
    expect(document.getElementById("demo-mirror")).toBeNull();
  });

  it("names the two attacks in the map", async () => {
    await renderPage();
    await expect
      .element(page.getByRole("rowheader", { name: "Recognise the mirror" }))
      .toBeVisible();
    await expect
      .element(
        page.getByRole("rowheader", { name: "Letter frequency analysis" }),
      )
      .toBeVisible();
  });
});
