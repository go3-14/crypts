import "../../app/ui/tokens.css";
import "../../app/ui/base.css";
import { renderToString } from "react-dom/server";
import { describe, expect, test } from "vitest";
import { render } from "vitest-browser-react";
import { page } from "vitest/browser";
import { PictureDemo } from "../../app/ui/reused-pad/PictureDemo";

const COPY = {
  heading: "Test pictures",
  intro: "Test introduction.",
  explanation: "Test explanation.",
};
const image = (name: string | RegExp) => page.getByRole("img", { name });
const pathOf = (name: RegExp) =>
  image(name).element().querySelector("path")?.getAttribute("d") ?? "";

describe("PictureDemo", () => {
  test("shows two encrypted pictures first, and no combined picture or explanation", async () => {
    await render(<PictureDemo copy={COPY} />);
    await expect.element(image(/^First encrypted picture/)).toBeVisible();
    await expect.element(image(/^Second encrypted picture/)).toBeVisible();
    expect(image(/^The two combined/).elements()).toEqual([]);
    expect(document.body.textContent).not.toContain("Test explanation.");
  });

  test("combining shows both outlines, says what they are and keeps focus on a control", async () => {
    await render(<PictureDemo copy={COPY} />);
    await page.getByRole("button", { name: "Combine the two" }).click();
    await expect
      .element(image("The two combined: the outlines of a house and a key."))
      .toBeVisible();
    await expect.element(page.getByText("Test explanation.")).toBeVisible();
    await expect
      .element(page.getByRole("button", { name: "Use a new pad" }))
      .toHaveFocus();
  });

  test("a new pad changes the noise but not the combined picture", async () => {
    await render(<PictureDemo copy={COPY} />);
    await page.getByRole("button", { name: "Combine the two" }).click();
    const noise = pathOf(/^First encrypted/);
    const combined = pathOf(/^The two combined/);
    await page.getByRole("button", { name: "Use a new pad" }).click();
    await expect.poll(() => pathOf(/^First encrypted/)).not.toBe(noise);
    expect(pathOf(/^The two combined/)).toBe(combined);
  });

  test("renders on the server without drawing a pad", () => {
    const html = renderToString(<PictureDemo copy={COPY} />);
    expect(html).toContain("Test pictures");
    expect(html).toBe(renderToString(<PictureDemo copy={COPY} />));
  });

  test("does not widen the page at 320 pixels", async () => {
    await page.viewport(320, 700);
    await render(<PictureDemo copy={COPY} />);
    await page.getByRole("button", { name: "Combine the two" }).click();
    const root = document.documentElement;
    expect(root.scrollWidth).toBeLessThanOrEqual(root.clientWidth);
    await page.viewport(1280, 800);
  });
});
