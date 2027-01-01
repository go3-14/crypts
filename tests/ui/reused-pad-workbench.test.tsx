import "../../app/ui/tokens.css";
import "../../app/ui/base.css";
import { afterEach, describe, expect, test, vi } from "vitest";
import { render } from "vitest-browser-react";
import { page, userEvent } from "vitest/browser";
import { CribWorkbench } from "../../app/ui/reused-pad/CribWorkbench";
import type { WorkbenchCopy } from "../../app/ui/reused-pad/types";

const COPY: WorkbenchCopy = {
  heading: "Test heading",
  intro: "Test introduction.",
  cribHelp: "Test help.",
  firstName: "Message one",
  secondName: "Message two",
  defaultCrib: "the",
};

const A = "Meet me at the station at ten, and bring the map.";
const B = "The train is late, so wait near the ticket office";
const PAD = Uint8Array.from({ length: 256 }, (_, i) => (i * 73 + 41) % 256);
const encrypt = (text: string) =>
  new TextEncoder().encode(text).map((byte, i) => byte ^ (PAD[i] ?? 0));

type Extra = { onNewPair?: () => void; onSolved?: () => void };
const bench = (first = A, second = B, extra: Extra = {}) => (
  <CribWorkbench
    first={encrypt(first)}
    second={encrypt(second)}
    copy={COPY}
    {...extra}
  />
);

const crib = () => page.getByRole("textbox", { name: "Crib" });
const button = (name: string | RegExp) => page.getByRole("button", { name });
const status = () => page.getByRole("status");
function slider(): HTMLInputElement {
  const input = document.querySelector<HTMLInputElement>('input[type="range"]');
  if (input === null) throw new Error("no slider");
  return input;
}
// What the tool says about one message, as a screen reader gets it.
const known = (name: string) => page.getByTestId(`known-${name}`);
async function moveTo(position: number) {
  slider().focus();
  await userEvent.keyboard("{Home}");
  if (position > 0) {
    await userEvent.keyboard("{ArrowRight}".repeat(position));
  }
}

afterEach(() => page.viewport(1280, 800));

describe("placing a crib", () => {
  test("shows the copy it is given", async () => {
    await render(bench());
    await expect
      .element(page.getByRole("heading", { name: "Test heading" }))
      .toBeVisible();
    await expect.element(page.getByText("Test introduction.")).toBeVisible();
    await expect.element(crib()).toHaveValue("the");
  });

  test("reads the other message at the true position", async () => {
    await render(bench());
    await crib().fill("he station");
    await moveTo(12);
    await expect
      .element(page.getByTestId("reading"))
      .toHaveTextContent(
        "Bytes 13 to 22: the other message would say “ late, so ”.",
      );
  });

  test("arrow keys move by one, and Page Up and Page Down by ten", async () => {
    await render(bench());
    slider().focus();
    await userEvent.keyboard("{ArrowRight}");
    expect(slider().value).toBe("1");
    await userEvent.keyboard("{PageUp}");
    expect(slider().value).toBe("11");
    await userEvent.keyboard("{PageDown}{ArrowLeft}");
    expect(slider().value).toBe("0");
  });

  test("the previous and next buttons move the crib and stop at the ends", async () => {
    await render(bench("abcd", "efgh"));
    // The keyboard is used, because a test click waits for a button that is marked as disabled at an end.
    const press = async (name: string) => {
      (button(name).element() as HTMLElement).focus();
      await userEvent.keyboard("{Enter}");
      await expect.element(button(name)).toHaveFocus();
    };
    await press("Previous position");
    expect(slider().value).toBe("0");
    await press("Next position");
    expect(slider().value).toBe("1");
    await press("Next position");
    expect(slider().value).toBe("1");
    await press("Previous position");
    expect(slider().value).toBe("0");
  });

  test("says so when the bytes are not text", async () => {
    await render(bench("aaaa", "\u0001\u0001\u0001\u0001"));
    await crib().fill("aa");
    await expect
      .element(page.getByTestId("reading"))
      .toHaveTextContent("Bytes 1 to 2: this gives bytes that are not text.");
    await expect
      .element(page.getByRole("cell", { name: "01, not text" }).first())
      .toBeInTheDocument();
  });

  test("an empty crib and one that is too long each get a message in place of the rows", async () => {
    await render(bench("abcd", "efgh"));
    await crib().fill("");
    await expect.element(page.getByText("Type a crib to start.")).toBeVisible();
    expect(document.querySelector('input[type="range"]')).toBeNull();
    await crib().fill("abcde");
    await expect
      .element(
        page.getByText(
          "The crib is longer than the 4 bytes that can be compared. Shorten it.",
        ),
      )
      .toBeVisible();
  });

  test("says when only part of the longer message can be compared", async () => {
    await render(bench("abcdefgh", "abcd"));
    await expect
      .element(
        page.getByText(
          "The messages have different lengths, so only the first 4 bytes can be compared.",
        ),
      )
      .toBeVisible();
  });

  test("keeps the start of the crib in view when the rows are wider than the screen", async () => {
    await page.viewport(320, 700);
    await render(bench());
    await crib().fill("he station");
    for (const position of [12, 30, 0]) {
      await moveTo(position);
      await expect
        .poll(() => {
          const strip = document.querySelector(".pad-strip");
          const cell = strip?.querySelector(".pad-strip__cell--crib");
          const name = strip?.querySelector("th");
          if (!strip || !cell || !name) return "missing";
          const { left, right } = cell.getBoundingClientRect();
          return (
            left >= name.getBoundingClientRect().right - 1 &&
            right <= strip.getBoundingClientRect().right + 1
          );
        })
        .toBe(true);
    }
  });

  test("does not widen the page at 320 pixels", async () => {
    await page.viewport(320, 700);
    await render(bench());
    await crib().fill("Meet me at the station at ten, and");
    await button("Rank the positions").click();
    await button("Lock in Message one").click();
    const root = document.documentElement;
    expect(root.scrollWidth).toBeLessThanOrEqual(root.clientWidth);
  });
});

describe("locking pieces", () => {
  test("a lock fills both messages, a swap exchanges them, and Remove clears them", async () => {
    await render(bench("abcd", "efgh"));
    await crib().fill("ab");
    await button("Lock in Message one").click();
    await expect
      .element(known("first"))
      .toHaveTextContent("Message one: 2 of 4 bytes known. ab, 2 unknown.");
    await expect
      .element(known("second"))
      .toHaveTextContent("Message two: 2 of 4 bytes known. ef, 2 unknown.");

    await button(/^Swap/).click();
    await expect
      .element(known("first"))
      .toHaveTextContent("Message one: 2 of 4 bytes known. ef, 2 unknown.");
    await expect
      .element(known("second"))
      .toHaveTextContent("Message two: 2 of 4 bytes known. ab, 2 unknown.");

    await button(/^Remove/).click();
    await expect
      .element(known("first"))
      .toHaveTextContent("Message one: 0 of 4 bytes known. 4 unknown.");
  });

  test("a clash is explained and leaves the earlier piece alone", async () => {
    await render(bench("abcd", "efgh"));
    await crib().fill("ab");
    await button("Lock in Message one").click();
    await crib().fill("ax");
    await button("Lock in Message one").click();
    await expect
      .element(status())
      .toHaveTextContent(
        "This piece disagrees with a locked piece at byte 2. Remove or swap that piece first, or try another position.",
      );
    await expect
      .element(known("first"))
      .toHaveTextContent("Message one: 2 of 4 bytes known. ab, 2 unknown.");
  });

  test("the same piece is not listed twice", async () => {
    await render(bench("abcd", "efgh"));
    await crib().fill("ab");
    await button("Lock in Message one").click();
    await button("Lock in Message one").click();
    await expect
      .element(status())
      .toHaveTextContent("That piece is already locked.");
    expect(button(/^Remove/).elements()).toHaveLength(1);
  });

  test("after Remove, focus goes to the next piece, or to the crib when none is left", async () => {
    await render(bench("abcd", "efgh"));
    await crib().fill("a");
    await button("Lock in Message one").click();
    await crib().fill("b");
    await button("Next position").click();
    await button("Lock in Message one").click();
    await button(/^Remove “a”/).click();
    await expect.element(button(/^Remove “b”/)).toHaveFocus();
    await userEvent.keyboard("{Enter}");
    await expect.element(crib()).toHaveFocus();
  });

  test("calls onSolved once, when every byte is known", async () => {
    const onSolved = vi.fn();
    await render(bench("abcd", "efgh", { onSolved }));
    await crib().fill("abc");
    await button("Lock in Message one").click();
    expect(onSolved).not.toHaveBeenCalled();
    await crib().fill("abcd");
    await button("Lock in Message one").click();
    expect(onSolved).toHaveBeenCalledTimes(1);
    await button(/^Swap “abc”/).click();
    await button(/^Remove “abc”/).click();
    await button(/^Swap “abcd”/).click();
    expect(onSolved).toHaveBeenCalledTimes(1);
  });

  test("a new pair clears the pieces and the ranking, and keeps focus on the button", async () => {
    const onNewPair = vi.fn();
    const screen = await render(bench(A, B, { onNewPair }));
    await button("Lock in Message one").click();
    await button("Rank the positions").click();
    await button("New pair").click();
    expect(onNewPair).toHaveBeenCalledTimes(1);
    await screen.rerender(bench(B, "Another message entirely", { onNewPair }));
    await expect
      .element(known("first"))
      .toHaveTextContent("Message one: 0 of 24 bytes known. 24 unknown.");
    expect(page.getByRole("table", { name: /positions/ }).elements()).toEqual(
      [],
    );
    await expect.element(button("New pair")).toHaveFocus();
  });

  test("a parent that renders again with the same ciphertexts loses nothing", async () => {
    const screen = await render(bench());
    await button("Lock in Message one").click();
    await screen.rerender(bench());
    expect(button(/^Remove/).elements()).toHaveLength(1);
  });

  test("two messages can be recovered with the keyboard alone", async () => {
    const onSolved = vi.fn();
    await render(bench("abcd", "efgh", { onSolved }));
    await userEvent.keyboard("{Tab}");
    await expect.element(crib()).toHaveFocus();
    await userEvent.keyboard("{Control>}a{/Control}abcd");
    for (let i = 0; i < 12 && onSolved.mock.calls.length === 0; i++) {
      await userEvent.keyboard("{Tab}");
      if (document.activeElement?.textContent === "Lock in Message one") {
        await userEvent.keyboard("{Enter}");
      }
    }
    expect(onSolved).toHaveBeenCalledTimes(1);
  });
});

describe("ranking positions", () => {
  const table = () => page.getByRole("table", { name: "Best five positions" });

  test("nothing is ranked until the button is pressed", async () => {
    await render(bench());
    expect(table().elements()).toEqual([]);
    expect(document.body.textContent).not.toMatch(/ruled out|trials/);
  });

  test("lists five positions, and choosing one moves the crib there", async () => {
    await render(bench());
    await crib().fill("he station");
    await button("Rank the positions").click();
    const rows = table().getByRole("row").elements();
    expect(rows).toHaveLength(6);
    expect(rows[1]?.textContent).toContain("late, so");
    await button("Go to byte 13").click();
    expect(slider().value).toBe("12");
    await expect
      .element(page.getByTestId("reading"))
      .toHaveTextContent(
        "Bytes 13 to 22: the other message would say “ late, so ”.",
      );
    await expect.element(table()).toBeVisible();
  });

  test("states the measured figure for these lengths, and what it was measured on", async () => {
    await render(bench());
    await crib().fill("station");
    await button("Rank the positions").click();
    await expect
      .element(
        page.getByText(
          "In testing, the true position was in the top five in 991 of 1,000 trials, with a crib of 6 bytes and messages of 60 bytes. The crib was really in one of the messages every time.",
        ),
      )
      .toBeVisible();
  });

  test("says when there is no measured figure", async () => {
    await render(bench());
    await crib().fill("at");
    await button("Rank the positions").click();
    await expect
      .element(page.getByText("There is no measured figure for these lengths."))
      .toBeVisible();
  });

  test("says when no position gives text", async () => {
    await render(bench("aaaa", "\u0001\u0001\u0001\u0001"));
    await crib().fill("aa");
    await button("Rank the positions").click();
    await expect
      .element(
        page.getByText("No position gives readable text. Try another crib."),
      )
      .toBeVisible();
    expect(table().elements()).toEqual([]);
  });

  test("editing the crib closes the list", async () => {
    await render(bench());
    await button("Rank the positions").click();
    await expect.element(table()).toBeVisible();
    await crib().fill("station");
    expect(table().elements()).toEqual([]);
  });
});
